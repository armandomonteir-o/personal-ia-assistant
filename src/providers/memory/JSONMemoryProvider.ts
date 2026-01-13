import { promises as fs } from "fs";
import { dirname } from "path";
import { randomUUID } from "crypto";
import { IMemoryProvider, Message } from "../../core/interfaces/IMemoryProvider";

/**
 * JSON file structure for storing conversation history
 */
interface MemoryFile {
  conversations: Array<{
    id: string;
    role: "user" | "assistant" | "system";
    content: string;
    timestamp: string; // ISO 8601 format
  }>;
  metadata: {
    totalMessages: number;
    lastAccessed: string;
  };
}

/**
 * Simple JSON-based memory provider for MVP.
 *
 * Trade-offs:
 * ✅ Zero dependencies, easy to debug, sufficient for 100-500 messages
 * ⚠️  Loads entire file into memory (acceptable for MVP)
 * ⚠️  No file locking (single-threaded CLI is safe)
 *
 * Migration path: Phase 2 → SQLite, Phase 3 → Vector DB
 */
export class JSONMemoryProvider implements IMemoryProvider {
  private filePath: string;

  constructor(filePath: string) {
    this.filePath = filePath;
  }

  /**
   * Saves a message to the JSON file.
   *
   * Implementation details:
   * - Generates UUID v4 for message ID
   * - Adds current timestamp
   * - Creates directory if it doesn't exist
   * - Appends to existing conversations array
   */
  async save(message: Omit<Message, "id" | "timestamp">): Promise<void> {
    const data = await this.load();

    const newMessage = {
      id: randomUUID(),
      role: message.role,
      content: message.content,
      timestamp: new Date().toISOString(),
    };

    data.conversations.push(newMessage);
    data.metadata.totalMessages = data.conversations.length;
    data.metadata.lastAccessed = new Date().toISOString();

    await this.write(data);
  }

  /**
   * Retrieves the most recent N messages.
   *
   * Implementation details:
   * - Uses Array.slice(-limit) to get last N items
   * - Converts ISO strings back to Date objects
   * - Returns in chronological order (oldest to newest)
   *
   * Time complexity: O(n) where n = total messages (acceptable for MVP)
   */
  async getRecent(limit: number): Promise<Message[]> {
    const data = await this.load();

    // Get last N messages
    const recentMessages = data.conversations.slice(-limit);

    // Convert ISO strings back to Date objects
    return recentMessages.map((msg) => ({
      id: msg.id,
      role: msg.role,
      content: msg.content,
      timestamp: new Date(msg.timestamp),
    }));
  }

  /**
   * Clears all messages from memory.
   *
   * Useful for:
   * - /clear CLI command
   * - Testing
   * - Starting fresh conversation
   */
  async clear(): Promise<void> {
    const emptyData: MemoryFile = {
      conversations: [],
      metadata: {
        totalMessages: 0,
        lastAccessed: new Date().toISOString(),
      },
    };

    await this.write(emptyData);
  }

  /**
   * Loads the JSON file, creating it if it doesn't exist.
   *
   * Error handling:
   * - File not found → Return empty structure
   * - Invalid JSON → Throw error (fail fast)
   * - Permission denied → Throw error (can't proceed)
   */
  private async load(): Promise<MemoryFile> {
    try {
      const content = await fs.readFile(this.filePath, "utf-8");
      return JSON.parse(content);
    } catch (error: any) {
      // File doesn't exist yet - return empty structure
      if (error.code === "ENOENT") {
        return {
          conversations: [],
          metadata: {
            totalMessages: 0,
            lastAccessed: new Date().toISOString(),
          },
        };
      }

      // Other errors (permission, invalid JSON) should bubble up
      throw error;
    }
  }

  /**
   * Writes data to the JSON file.
   *
   * Implementation details:
   * - Creates parent directory if it doesn't exist
   * - Pretty-prints JSON with 2-space indentation (human-readable)
   * - Atomic write (writes to temp file, then renames - future improvement)
   */
  private async write(data: MemoryFile): Promise<void> {
    // Ensure directory exists
    const dir = dirname(this.filePath);
    await fs.mkdir(dir, { recursive: true });

    // Write with pretty formatting for debuggability
    await fs.writeFile(this.filePath, JSON.stringify(data, null, 2), "utf-8");
  }
}

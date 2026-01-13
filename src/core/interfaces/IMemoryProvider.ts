/**
 * Represents a single message in the conversation history
 */
export interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: Date;
}

/**
 * Interface for memory providers that store and retrieve conversation history.
 *
 * This abstraction allows us to switch between different storage mechanisms
 * (JSON, SQLite, vector databases) without changing the core application logic.
 *
 * Design principle: Dependency Inversion (SOLID)
 * - High-level modules (Agent) depend on this abstraction
 * - Low-level modules (JSONMemoryProvider) implement this interface
 */
export interface IMemoryProvider {
  /**
   * Saves a message to the memory store
   * @param message - The message to save (without id/timestamp, those are generated)
   */
  save(message: Omit<Message, "id" | "timestamp">): Promise<void>;

  /**
   * Retrieves the most recent messages from memory
   * @param limit - Maximum number of messages to retrieve
   * @returns Array of messages, ordered from oldest to newest
   */
  getRecent(limit: number): Promise<Message[]>;

  /**
   * Clears all messages from memory
   * Useful for testing and the /clear command
   */
  clear(): Promise<void>;

  /**
   * Searches for messages matching a query (Phase 2 - semantic search)
   * @param query - The search query
   * @returns Array of matching messages
   */
  search?(query: string): Promise<Message[]>;
}

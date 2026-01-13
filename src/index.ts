import Anthropic from "@anthropic-ai/sdk";
import * as dotenv from "dotenv";
import { JSONMemoryProvider } from "./providers/memory/JSONMemoryProvider";

// Load environment variables
dotenv.config();

/**
 * Demo script to test memory integration with AI
 *
 * This script demonstrates:
 * 1. Loading conversation history from memory
 * 2. Sending context to the AI
 * 3. Saving both user and AI messages
 * 4. AI remembering previous context
 */
async function main() {
  console.log("🤖 Second Assistant - Initializing with Memory...\n");

  // Validate API key
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.error("❌ Error: ANTHROPIC_API_KEY not found in .env file");
    console.log("\nPlease:");
    console.log("1. Copy .env.example to .env");
    console.log("2. Add your API key from https://console.anthropic.com/");
    process.exit(1);
  }

  // Get configuration from environment
  const memoryPath = process.env.MEMORY_FILE_PATH || "./data/memory.json";
  const maxContextMessages = parseInt(
    process.env.MAX_CONTEXT_MESSAGES || "50",
    10
  );

  console.log(`📁 Memory file: ${memoryPath}`);
  console.log(`📊 Max context messages: ${maxContextMessages}\n`);

  // Initialize providers
  const client = new Anthropic({ apiKey });
  const memory = new JSONMemoryProvider(memoryPath);

  try {
    // Step 1: Save a user message
    const userMessage = "Estou construindo o Second Assistant!";
    console.log(`👤 User: ${userMessage}`);

    await memory.save({
      role: "user",
      content: userMessage,
    });

    // Step 2: Get recent conversation history
    const conversationHistory = await memory.getRecent(maxContextMessages);
    console.log(`💭 Loaded ${conversationHistory.length} messages from memory\n`);

    // Step 3: Convert our Message format to Anthropic's format
    // Our format: { id, role, content, timestamp }
    // Anthropic format: { role, content }
    const apiMessages = conversationHistory.map((msg) => ({
      role: msg.role as "user" | "assistant", // Type assertion for API
      content: msg.content,
    }));

    // Step 4: Send to AI with context
    console.log("🧠 Sending to AI with conversation context...\n");

    const response = await client.messages.create({
      model: "claude-sonnet-4-5-20250929",
      max_tokens: 1024,
      messages: apiMessages,
    });

    // Step 5: Extract AI response
    const textContent = response.content.find((block) => block.type === "text");

    if (textContent && textContent.type === "text") {
      const aiResponse = textContent.text;
      console.log(`🤖 Assistant: ${aiResponse}\n`);

      // Step 6: Save AI response to memory
      await memory.save({
        role: "assistant",
        content: aiResponse,
      });

      console.log("✅ Response saved to memory");
    }

    // Step 7: Show memory stats
    const totalMessages = await memory.getRecent(1000);
    console.log(`\n📊 Total messages in memory: ${totalMessages.length}`);
    console.log(
      `🎉 Milestone 2 Complete: Memory integrated with AI!\n`
    );
    console.log("💡 Try running again to see the AI remember your name!");
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
}

// Run the main function
main();

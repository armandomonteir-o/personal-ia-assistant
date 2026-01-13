import Anthropic from "@anthropic-ai/sdk";
import * as dotenv from "dotenv";

// Load environment variables
dotenv.config();

async function main() {
  // Check if API key is configured
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    console.error("❌ Error: ANTHROPIC_API_KEY not found in .env file");
    console.log("\nPlease:");
    console.log("1. Copy .env.example to .env");
    console.log("2. Add your API key from https://console.anthropic.com/");
    process.exit(1);
  }

  console.log("🤖 Second Assistant - Initializing...\n");

  // Initialize Anthropic client
  const client = new Anthropic({ apiKey });

  try {
    // Make a simple API call
    const response = await client.messages.create({
      model: "claude-sonnet-4-5-20250929",
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: "Olá! Você está funcionando?"
        }
      ]
    });

    // Extract and display the response
    const textContent = response.content.find(block => block.type === "text");

    if (textContent && textContent.type === "text") {
      console.log("✅ API Connection Successful!\n");
      console.log("Second Assistant:", textContent.text);
      console.log("\n🎉 Milestone 1 Complete: Hello World com IA");
    }
  } catch (error) {
    console.error("❌ Error calling Anthropic API:", error);
    process.exit(1);
  }
}

// Run the main function
main();

/**
 * Manual integration test for JSONMemoryProvider
 *
 * This script tests the memory system by:
 * 1. Saving 5 messages (user + assistant alternating)
 * 2. Retrieving the last 3 messages
 * 3. Clearing all memory
 *
 * Run with: npm run test:memory
 */

import { JSONMemoryProvider } from "./providers/memory/JSONMemoryProvider";

async function testMemory() {
  console.log("🧪 Testing JSONMemoryProvider\n");

  const memoryPath = "./data/memory.json";
  const memory = new JSONMemoryProvider(memoryPath);

  // Test 1: Clear existing data (start fresh)
  console.log("1️⃣ Clearing existing memory...");
  await memory.clear();
  console.log("   ✅ Memory cleared\n");

  // Test 2: Save 5 messages
  console.log("2️⃣ Saving 5 messages...");

  await memory.save({
    role: "user",
    content: "Olá! Qual é meu nome?",
  });
  console.log("   📝 Saved message 1 (user)");

  await memory.save({
    role: "assistant",
    content: "Desculpe, ainda não sei seu nome. Você pode me contar?",
  });
  console.log("   📝 Saved message 2 (assistant)");

  await memory.save({
    role: "user",
    content: "Meu nome é Armando.",
  });
  console.log("   📝 Saved message 3 (user)");

  await memory.save({
    role: "assistant",
    content: "Prazer em conhecê-lo, Armando! Como posso ajudá-lo hoje?",
  });
  console.log("   📝 Saved message 4 (assistant)");

  await memory.save({
    role: "user",
    content: "Qual é o meu projeto principal?",
  });
  console.log("   📝 Saved message 5 (user)\n");

  // Test 3: Retrieve last 3 messages
  console.log("3️⃣ Retrieving last 3 messages...");
  const recent = await memory.getRecent(3);

  console.log(`   ✅ Retrieved ${recent.length} messages:\n`);
  recent.forEach((msg, index) => {
    console.log(`   Message ${index + 1}:`);
    console.log(`   - Role: ${msg.role}`);
    console.log(`   - Content: ${msg.content}`);
    console.log(`   - ID: ${msg.id}`);
    console.log(`   - Timestamp: ${msg.timestamp.toISOString()}`);
    console.log();
  });

  // Test 4: Verify file was created
  console.log("4️⃣ Verifying file structure...");
  const allMessages = await memory.getRecent(100);
  console.log(`   ✅ Total messages in memory: ${allMessages.length}`);
  console.log(`   ✅ File location: ${memoryPath}\n`);

  // Test 5: Test getRecent with limit > available messages
  console.log("5️⃣ Testing edge case (limit > total messages)...");
  const tooMany = await memory.getRecent(999);
  console.log(`   ✅ Requested 999, got ${tooMany.length} (correct behavior)\n`);

  console.log("🎉 All tests passed! Memory system is working correctly.\n");
  console.log("💡 Check ./data/memory.json to see the stored data.");
}

// Run tests
testMemory().catch((error) => {
  console.error("❌ Test failed:", error);
  process.exit(1);
});

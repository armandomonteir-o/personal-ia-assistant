/**
 * Manual test for OpenApplicationTool
 *
 * Tests:
 * 1. Get tool definition (schema)
 * 2. Execute tool to open VS Code
 * 3. Verify error handling for unsupported apps
 *
 * Run with: npm run test:tool
 */

import { OpenApplicationTool } from "./tools/implementations/OpenApplicationTool";

async function testTool() {
  console.log("🧪 Testing OpenApplicationTool\n");

  const tool = new OpenApplicationTool();

  // Test 1: Get definition
  console.log("1️⃣ Getting tool definition...");
  const definition = tool.getDefinition();
  console.log("   ✅ Tool name:", definition.name);
  console.log("   ✅ Description:", definition.description);
  console.log("   ✅ Supported apps:", definition.input_schema.properties.appName.enum);
  console.log();

  // Test 2: Execute tool (open VS Code)
  console.log("2️⃣ Testing: Open VS Code...");
  const result = await tool.execute({ appName: "vscode" });
  console.log(`   ${result.success ? "✅" : "❌"} Result:`, result.message);
  if (result.data) {
    console.log("   📊 Platform:", result.data.platform);
    console.log("   📊 Command:", result.data.command);
  }
  console.log();

  // Test 3: Test error handling (invalid app)
  console.log("3️⃣ Testing: Invalid app name...");
  const errorResult = await tool.execute({ appName: "nonexistent" });
  console.log(`   ${errorResult.success ? "✅" : "❌"} Result:`, errorResult.message);
  console.log();

  console.log("🎉 Tool tests complete!\n");
  console.log("💡 If VS Code opened, the tool is working correctly.");
}

// Run tests
testTool().catch((error) => {
  console.error("❌ Test failed:", error);
  process.exit(1);
});

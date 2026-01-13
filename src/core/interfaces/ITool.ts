/**
 * Tool definition following Anthropic's tool use specification
 * @see https://docs.anthropic.com/en/docs/tool-use
 */
export interface ToolDefinition {
  /**
   * Unique name of the tool (e.g., "open_application")
   * Must be alphanumeric with underscores
   */
  name: string;

  /**
   * Human-readable description of what the tool does
   * The AI uses this to decide when to call the tool
   * Be clear and specific!
   */
  description: string;

  /**
   * JSON Schema describing the tool's input parameters
   * @see https://json-schema.org/
   */
  input_schema: {
    type: "object";
    properties: Record<string, any>;
    required?: string[];
  };
}

/**
 * Result of executing a tool
 */
export interface ToolResult {
  /**
   * Whether the tool executed successfully
   */
  success: boolean;

  /**
   * Human-readable result message
   * This is sent back to the AI to incorporate in its response
   */
  message: string;

  /**
   * Optional structured data for debugging
   */
  data?: any;
}

/**
 * Interface for tools that the AI can invoke.
 *
 * Design pattern: Strategy Pattern
 * - Each tool is a different strategy for performing actions
 * - ToolManager orchestrates which tool to call
 *
 * Example tools:
 * - OpenApplicationTool: Opens apps (VS Code, Chrome, etc.)
 * - WebSearchTool: Searches the web (future)
 * - FileOperationTool: Reads/writes files (future)
 *
 * Implementation guide:
 * 1. Define the tool schema in getDefinition()
 * 2. Implement the actual logic in execute()
 * 3. Return user-friendly messages (the AI will see them)
 * 4. Handle errors gracefully (fail fast, clear messages)
 */
export interface ITool {
  /**
   * Returns the tool definition for the AI API
   * Called once during initialization
   */
  getDefinition(): ToolDefinition;

  /**
   * Executes the tool with given arguments
   * Called when the AI decides to use this tool
   *
   * @param args - Arguments matching the input_schema
   * @returns Result with success status and message
   */
  execute(args: Record<string, any>): Promise<ToolResult>;
}

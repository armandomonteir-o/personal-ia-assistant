import { ITool } from "./ITool";

/**
 * Normalized message format across all AI providers
 * Abstracts away provider-specific message structures
 */
export interface AIMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

/**
 * Normalized tool call structure
 * Different providers return tool calls differently:
 * - Anthropic: content blocks with type "tool_use"
 * - OpenAI: tool_calls array in message
 * - Ollama: No tool support yet
 */
export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, any>;
}

/**
 * Normalized AI response across all providers
 * Each provider's response is converted to this format
 */
export interface AIResponse {
  /**
   * Main text content from the AI
   */
  content: string;

  /**
   * Tool calls requested by the AI (if any)
   * Only populated when AI decides to use a tool
   */
  toolCalls?: ToolCall[];

  /**
   * Why the AI stopped generating
   * - "end_turn": Normal completion
   * - "tool_use": AI wants to use a tool
   * - "max_tokens": Hit token limit
   */
  stopReason: "end_turn" | "tool_use" | "max_tokens";
}

/**
 * Interface for AI providers (Anthropic, OpenAI, Ollama, etc.)
 *
 * Design Pattern: Strategy Pattern
 * - Each provider is a different strategy for getting AI responses
 * - AIProviderFactory selects which strategy to use
 * - Application code is decoupled from provider-specific APIs
 *
 * Benefits:
 * - Easy to switch providers (just change .env)
 * - Easy to add new providers (implement this interface)
 * - Testable (can mock this interface)
 * - Cost optimization (use cheaper providers for dev/test)
 *
 * Example providers:
 * - ClaudeProvider: Anthropic Claude (high quality, expensive)
 * - OpenAIProvider: GPT-3.5/GPT-4 (cheaper options available)
 * - OllamaProvider: Local models (free, private)
 */
export interface IAIProvider {
  /**
   * Send messages to the AI and get a response
   *
   * This is the core method that abstracts away provider-specific APIs.
   * Each provider converts AIMessage[] to its own format, calls its API,
   * then converts the response back to AIResponse.
   *
   * @param messages - Conversation history in normalized format
   * @param options - Optional parameters (maxTokens, temperature, tools)
   * @returns Normalized AI response
   */
  sendMessage(
    messages: AIMessage[],
    options?: {
      maxTokens?: number;
      temperature?: number;
      tools?: any[]; // Provider-specific tool format
    }
  ): Promise<AIResponse>;

  /**
   * Get human-readable provider name for logging
   * Examples: "Anthropic Claude", "OpenAI GPT-4", "Ollama (llama2)"
   */
  getProviderName(): string;

  /**
   * Convert ITool definitions to provider-specific format
   *
   * Different providers have different tool schemas:
   * - Anthropic: { name, description, input_schema }
   * - OpenAI: { type: "function", function: { name, description, parameters } }
   * - Ollama: No tool support (returns empty array)
   *
   * @param tools - Array of ITool implementations
   * @returns Provider-specific tool definitions
   */
  formatTools(tools: ITool[]): any;
}

import Anthropic from "@anthropic-ai/sdk";
import {
  IAIProvider,
  AIMessage,
  AIResponse,
} from "../../core/interfaces/IAIProvider";
import { ITool } from "../../core/interfaces/ITool";

/**
 * Anthropic Claude AI provider implementation
 *
 * Wraps the Anthropic SDK to implement our IAIProvider interface.
 * This was extracted from the original src/index.ts to support
 * multiple AI providers.
 *
 * Features:
 * - Claude Sonnet 4.5 (default) or other Claude models
 * - Tool calling support (excellent quality)
 * - Streaming support (future)
 *
 * Cost: ~$3-15 per 1M tokens (input/output)
 *
 * API Reference: https://docs.anthropic.com/
 */
export class ClaudeProvider implements IAIProvider {
  private client: Anthropic;
  private model: string;

  /**
   * Initialize Claude provider
   *
   * @param apiKey - Anthropic API key (sk-ant-...)
   * @param model - Claude model to use (default: claude-sonnet-4-5-20250929)
   */
  constructor(apiKey: string, model: string = "claude-sonnet-4-5-20250929") {
    this.client = new Anthropic({ apiKey });
    this.model = model;
  }

  async sendMessage(
    messages: AIMessage[],
    options?: {
      maxTokens?: number;
      temperature?: number;
      tools?: any[];
    }
  ): Promise<AIResponse> {
    // Call Anthropic API with normalized messages
    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: options?.maxTokens || 1024,
      messages: messages.map((m) => ({
        role: m.role as "user" | "assistant", // Anthropic doesn't support "system" in messages array
        content: m.content,
      })),
      tools: options?.tools, // Anthropic tool format
    });

    // Extract text content from response
    // Anthropic returns an array of content blocks
    const textContent = response.content.find((block) => block.type === "text");

    // Extract tool calls if any
    const toolUseBlocks = response.content.filter(
      (block) => block.type === "tool_use"
    );

    const toolCalls =
      toolUseBlocks.length > 0
        ? toolUseBlocks.map((block) => {
            if (block.type === "tool_use") {
              return {
                id: block.id,
                name: block.name,
                arguments: block.input,
              };
            }
            return null;
          }).filter((tc) => tc !== null) as any[]
        : undefined;

    return {
      content: textContent?.type === "text" ? textContent.text : "",
      toolCalls,
      stopReason: response.stop_reason as any,
    };
  }

  getProviderName(): string {
    return `Anthropic Claude (${this.model})`;
  }

  formatTools(tools: ITool[]): any {
    // Anthropic uses the same format as our ITool.getDefinition()
    // No conversion needed!
    return tools.map((t) => t.getDefinition());
  }
}

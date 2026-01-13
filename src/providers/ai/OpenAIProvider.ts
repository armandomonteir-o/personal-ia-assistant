import OpenAI from "openai";
import {
  IAIProvider,
  AIMessage,
  AIResponse,
} from "../../core/interfaces/IAIProvider";
import { ITool } from "../../core/interfaces/ITool";

/**
 * OpenAI GPT provider implementation
 *
 * Supports GPT-3.5 and GPT-4 models for cost optimization.
 *
 * Cost comparison:
 * - GPT-4 Turbo: $10/$30 per 1M tokens (similar to Claude)
 * - GPT-3.5 Turbo: $0.50/$1.50 per 1M tokens (10x cheaper!)
 *
 * Recommended usage:
 * - Development/testing: GPT-3.5 Turbo (fast + cheap)
 * - Production: GPT-4 Turbo (high quality)
 * - Cost-sensitive: GPT-3.5 Turbo (still very capable)
 *
 * API Reference: https://platform.openai.com/docs
 */
export class OpenAIProvider implements IAIProvider {
  private client: OpenAI;
  private model: string;

  /**
   * Initialize OpenAI provider
   *
   * @param apiKey - OpenAI API key (sk-...)
   * @param model - GPT model (default: gpt-4-turbo, or gpt-3.5-turbo for cost savings)
   */
  constructor(apiKey: string, model: string = "gpt-4-turbo") {
    this.client = new OpenAI({ apiKey });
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
    // Call OpenAI API with normalized messages
    const response = await this.client.chat.completions.create({
      model: this.model,
      max_tokens: options?.maxTokens || 1024,
      temperature: options?.temperature || 0.7,
      messages: messages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
      tools: options?.tools, // OpenAI tool format
    });

    const choice = response.choices[0];

    // Extract tool calls if any
    const toolCalls = choice.message.tool_calls?.map((tc) => ({
      id: tc.id,
      name: tc.function.name,
      arguments: JSON.parse(tc.function.arguments),
    }));

    // Determine stop reason
    let stopReason: "end_turn" | "tool_use" | "max_tokens" = "end_turn";
    if (choice.finish_reason === "tool_calls") {
      stopReason = "tool_use";
    } else if (choice.finish_reason === "length") {
      stopReason = "max_tokens";
    }

    return {
      content: choice.message.content || "",
      toolCalls,
      stopReason,
    };
  }

  getProviderName(): string {
    return `OpenAI GPT (${this.model})`;
  }

  formatTools(tools: ITool[]): any {
    // Convert from Anthropic format to OpenAI format
    // Anthropic: { name, description, input_schema }
    // OpenAI: { type: "function", function: { name, description, parameters } }
    return tools.map((t) => {
      const def = t.getDefinition();
      return {
        type: "function" as const,
        function: {
          name: def.name,
          description: def.description,
          parameters: def.input_schema, // OpenAI uses "parameters" instead of "input_schema"
        },
      };
    });
  }
}

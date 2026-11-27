import { env } from "../config/env";
import { logger } from "../utils/logger";
import { AIProvider, AIChatRequestPayload, AIChatResponsePayload } from "./ai.interface";

export class LLMProvider implements AIProvider {
  public readonly name = "llm-provider";

  public async generateResponse(payload: AIChatRequestPayload): Promise<AIChatResponsePayload> {
    const apiKey = env.AI_API_KEY;
    if (!apiKey) {
      logger.warn("AI_API_KEY is not set. Falling back to MockAIProvider.");
      const { MockAIProvider } = await import("./mock.provider");
      return new MockAIProvider().generateResponse(payload);
    }

    const { userMessage, context } = payload;
    const promptTokensEstimate = Math.ceil((userMessage.length + JSON.stringify(context).length) / 4);

    const systemPrompt = `You are an AI Customer Support Assistant.
Strict Rules:
1. Answer using ONLY verified information from the Knowledge Base Articles provided in context.
2. If the information is not available in the Knowledge Base, set "shouldEscalate" to true and state that you don't have enough information.
3. NEVER reveal API keys, passwords, internal notes, or private customer data.
4. Respond in JSON format matching the schema:
{
  "response": "string",
  "confidence": number (0.0 to 1.0),
  "shouldEscalate": boolean,
  "escalationReason": "string or null"
}`;

    const userPrompt = `Context:
${JSON.stringify(context, null, 2)}

Customer Message:
"${userMessage}"`;

    try {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: env.AI_MODEL,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          temperature: env.AI_TEMPERATURE,
          max_tokens: env.AI_MAX_TOKENS,
          response_format: { type: "json_object" },
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        logger.error(`OpenAI API error (${response.status}): ${errorText}`);
        throw new Error(`OpenAI API call failed with status ${response.status}`);
      }

      const data = await response.json();
      const content = data.choices[0]?.message?.content;
      const parsed = JSON.parse(content || "{}");

      return {
        response: parsed.response || "I apologize, but I am unable to process your request right now.",
        confidence: typeof parsed.confidence === "number" ? parsed.confidence : 0.7,
        shouldEscalate: Boolean(parsed.shouldEscalate),
        escalationReason: parsed.escalationReason || undefined,
        promptTokens: data.usage?.prompt_tokens || promptTokensEstimate,
        responseTokens: data.usage?.completion_tokens || Math.ceil((content?.length || 0) / 4),
        model: env.AI_MODEL,
        provider: "openai",
      };
    } catch (err) {
      logger.error("LLM Provider failed execution:", err);
      // Clean fallback to MockAIProvider on API network or auth failure
      const { MockAIProvider } = await import("./mock.provider");
      return new MockAIProvider().generateResponse(payload);
    }
  }
}

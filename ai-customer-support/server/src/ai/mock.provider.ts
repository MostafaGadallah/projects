import { AIProvider, AIChatRequestPayload, AIChatResponsePayload } from "./ai.interface";

export class MockAIProvider implements AIProvider {
  public readonly name = "mock-ai-provider";

  public async generateResponse(payload: AIChatRequestPayload): Promise<AIChatResponsePayload> {
    const { userMessage, context } = payload;
    const lowerMessage = userMessage.toLowerCase();

    // Estimate tokens
    const promptTokens = Math.ceil((userMessage.length + JSON.stringify(context).length) / 4);

    // 1. Explicit Human Support or Escalation Keywords
    const humanKeywords = ["human", "agent", "representative", "person", "supervisor", "escalate", "speak to someone", "call me"];
    const isHumanRequested = humanKeywords.some((keyword) => lowerMessage.includes(keyword));

    if (isHumanRequested) {
      const responseText = "I understand you would like to speak with a human support agent. I have flagged your request and escalated it to our support team.";
      return {
        response: responseText,
        confidence: 0.95,
        shouldEscalate: true,
        escalationReason: "Customer explicitly requested human assistance.",
        promptTokens,
        responseTokens: Math.ceil(responseText.length / 4),
        model: "mock-support-v1",
        provider: "mock",
      };
    }

    // 2. Sensitive / Account Action Keywords requiring Human Intervention
    const sensitiveKeywords = ["refund", "billing dispute", "delete account", "cancel subscription", "chargeback", "security breach", "stolen"];
    const isSensitiveAction = sensitiveKeywords.some((keyword) => lowerMessage.includes(keyword));

    if (isSensitiveAction) {
      const responseText = "Account modifications, billing disputes, and cancellation requests require manual verification by an authorized support agent. I am escalating this ticket for agent review.";
      return {
        response: responseText,
        confidence: 0.85,
        shouldEscalate: true,
        escalationReason: "Request involves sensitive account/billing action requiring human authorization.",
        promptTokens,
        responseTokens: Math.ceil(responseText.length / 4),
        model: "mock-support-v1",
        provider: "mock",
      };
    }

    // 3. Knowledge Base Context Matching
    if (context.knowledgeArticles && context.knowledgeArticles.length > 0) {
      const matchingArticle = context.knowledgeArticles.find((art) => {
        const titleMatch = art.title.toLowerCase().split(" ").some((word) => word.length > 3 && lowerMessage.includes(word));
        const contentMatch = art.content.toLowerCase().split(" ").some((word) => word.length > 4 && lowerMessage.includes(word));
        return titleMatch || contentMatch;
      }) || context.knowledgeArticles[0];

      if (matchingArticle) {
        const responseText = `Based on our knowledge base article "${matchingArticle.title}":\n\n${matchingArticle.content}\n\nDoes this help resolve your issue? If you need additional assistance, feel free to ask or request a human agent.`;
        return {
          response: responseText,
          confidence: 0.92,
          shouldEscalate: false,
          suggestedCategory: context.ticketCategory,
          promptTokens,
          responseTokens: Math.ceil(responseText.length / 4),
          model: "mock-support-v1",
          provider: "mock",
        };
      }
    }

    // 4. Low Confidence Fallback
    const fallbackText = "Thank you for reaching out. Based on the available information, I am unable to resolve your specific inquiry directly. Would you like me to connect you with a human support agent?";
    return {
      response: fallbackText,
      confidence: 0.50,
      shouldEscalate: true,
      escalationReason: "Low AI confidence due to missing relevant knowledge base context.",
      promptTokens,
      responseTokens: Math.ceil(fallbackText.length / 4),
      model: "mock-support-v1",
      provider: "mock",
    };
  }
}

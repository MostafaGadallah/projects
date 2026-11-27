import { prisma } from "../config/prisma";
import { env } from "../config/env";
import { logger } from "../utils/logger";
import { AIProvider, AIChatRequestPayload, AIChatResponsePayload, KnowledgeContextArticle } from "./ai.interface";
import { MockAIProvider } from "./mock.provider";
import { LLMProvider } from "./llm.provider";

export class AIService {
  private provider: AIProvider;

  constructor() {
    if (env.AI_PROVIDER === "openai" && env.AI_API_KEY) {
      this.provider = new LLMProvider();
    } else {
      this.provider = new MockAIProvider();
    }
  }

  /**
   * RAG Knowledge Base Retrieval
   * Retrieves relevant PUBLISHED articles based on user search keywords
   */
  private async retrieveRelevantKnowledge(query: string, categoryId?: string): Promise<KnowledgeContextArticle[]> {
    const keywords = query
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .split(/\s+/)
      .filter((w) => w.length > 3);

    const articles = await prisma.knowledgeArticle.findMany({
      where: {
        status: "PUBLISHED",
        ...(categoryId ? { categoryId } : {}),
      },
      include: {
        category: true,
      },
      take: 10,
    });

    if (keywords.length === 0) {
      return articles.slice(0, 3).map((art) => ({
        id: art.id,
        title: art.title,
        slug: art.slug,
        content: art.content,
        categoryName: art.category.name,
      }));
    }

    // Score articles by keyword matches
    const scored = articles.map((art) => {
      const text = `${art.title} ${art.content} ${art.tags}`.toLowerCase();
      let matchCount = 0;
      for (const kw of keywords) {
        if (text.includes(kw)) matchCount++;
      }
      return { article: art, matchCount };
    });

    return scored
      .filter((item) => item.matchCount > 0)
      .sort((a, b) => b.matchCount - a.matchCount)
      .slice(0, 4)
      .map((item) => ({
        id: item.article.id,
        title: item.article.title,
        slug: item.article.slug,
        content: item.article.content,
        categoryName: item.article.category.name,
      }));
  }

  /**
   * Primary AI Response Generator
   */
  public async processCustomerMessage(params: {
    userId?: string;
    userName?: string;
    message: string;
    conversationId?: string;
    ticketId?: string;
    categoryId?: string;
  }): Promise<AIChatResponsePayload> {
    const startTime = Date.now();

    // 1. Load Knowledge Base RAG Context
    const knowledgeArticles = await this.retrieveRelevantKnowledge(params.message, params.categoryId);

    // 2. Load recent message history if ticketId is provided
    let recentMessages: Array<{ senderType: string; content: string }> = [];
    if (params.ticketId) {
      const dbMessages = await prisma.ticketMessage.findMany({
        where: {
          ticketId: params.ticketId,
          isInternal: false, // MANDATORY SAFETY: Never pass internal notes to AI
        },
        orderBy: { createdAt: "asc" },
        take: 5,
        select: {
          senderType: true,
          content: true,
        },
      });
      recentMessages = dbMessages;
    }

    // 3. Assemble Safe Request Payload
    const payload: AIChatRequestPayload = {
      userMessage: params.message,
      context: {
        userName: params.userName,
        knowledgeArticles,
        recentMessages,
      },
    };

    // 4. Call Active AI Provider
    let result: AIChatResponsePayload;
    let success = true;
    let errorMessage: string | undefined;

    try {
      result = await this.provider.generateResponse(payload);
    } catch (err: any) {
      success = false;
      errorMessage = err.message || "AI generation error";
      logger.error("AI Service Error:", err);
      // Safe fallback response
      result = {
        response: "Our automated assistant is currently unavailable. Your request has been queued for our support team.",
        confidence: 0,
        shouldEscalate: true,
        escalationReason: "AI provider service error",
        promptTokens: 0,
        responseTokens: 0,
        model: "fallback",
        provider: this.provider.name,
      };
    }

    const latencyMs = Date.now() - startTime;

    // 5. Track AI Interaction in Database
    try {
      await prisma.aIInteraction.create({
        data: {
          userId: params.userId,
          conversationId: params.conversationId,
          ticketId: params.ticketId,
          provider: result.provider,
          model: result.model,
          promptTokens: result.promptTokens,
          responseTokens: result.responseTokens,
          latencyMs,
          success,
          escalationTriggered: result.shouldEscalate,
          errorMessage,
        },
      });
    } catch (dbErr) {
      logger.error("Failed to record AIInteraction log:", dbErr);
    }

    return result;
  }
}

export const aiService = new AIService();

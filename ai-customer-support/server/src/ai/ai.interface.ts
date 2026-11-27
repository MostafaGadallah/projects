export interface KnowledgeContextArticle {
  id: string;
  title: string;
  slug: string;
  content: string;
  categoryName?: string;
}

export interface ChatHistoryItem {
  senderType: string;
  content: string;
}

export interface AIChatContext {
  userName?: string;
  ticketCategory?: string;
  ticketPriority?: string;
  knowledgeArticles?: KnowledgeContextArticle[];
  recentMessages?: ChatHistoryItem[];
}

export interface AIChatRequestPayload {
  userMessage: string;
  context: AIChatContext;
}

export interface AIChatResponsePayload {
  response: string;
  confidence: number; // 0.0 to 1.0
  shouldEscalate: boolean;
  escalationReason?: string;
  suggestedCategory?: string;
  suggestedPriority?: string;
  promptTokens: number;
  responseTokens: number;
  model: string;
  provider: string;
}

export interface AIProvider {
  readonly name: string;
  generateResponse(payload: AIChatRequestPayload): Promise<AIChatResponsePayload>;
}

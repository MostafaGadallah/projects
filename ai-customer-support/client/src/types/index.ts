export enum UserRole {
  CUSTOMER = "CUSTOMER",
  AGENT = "AGENT",
  ADMIN = "ADMIN",
}

export enum UserStatus {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
  SUSPENDED = "SUSPENDED",
}

export enum TicketPriority {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
  URGENT = "URGENT",
}

export enum TicketStatus {
  OPEN = "OPEN",
  IN_PROGRESS = "IN_PROGRESS",
  WAITING_FOR_CUSTOMER = "WAITING_FOR_CUSTOMER",
  RESOLVED = "RESOLVED",
  CLOSED = "CLOSED",
  ESCALATED = "ESCALATED",
}

export enum SenderType {
  CUSTOMER = "CUSTOMER",
  AGENT = "AGENT",
  AI = "AI",
  SYSTEM = "SYSTEM",
}

export enum MessageType {
  TEXT = "TEXT",
  AI_RESPONSE = "AI_RESPONSE",
  SYSTEM_EVENT = "SYSTEM_EVENT",
  INTERNAL_NOTE = "INTERNAL_NOTE",
}

export enum ArticleStatus {
  DRAFT = "DRAFT",
  PUBLISHED = "PUBLISHED",
  ARCHIVED = "ARCHIVED",
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
  _count?: {
    tickets: number;
    knowledgeArticles: number;
  };
}

export interface TicketStatusHistory {
  id: string;
  previousStatus: TicketStatus;
  newStatus: TicketStatus;
  reason?: string;
  createdAt: string;
  changedBy?: {
    id: string;
    name: string;
    role: string;
  };
}

export interface TicketAssignment {
  id: string;
  status: string;
  assignedAt: string;
  agent: {
    id: string;
    name: string;
    email: string;
  };
  assignedBy?: {
    id: string;
    name: string;
  };
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  customerId: string;
  customer?: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  assignedAgentId?: string | null;
  assignedAgent?: {
    id: string;
    name: string;
    email: string;
    role: string;
  } | null;
  subject: string;
  description: string;
  categoryId: string;
  category?: Category;
  priority: TicketPriority;
  status: TicketStatus;
  source: string;
  resolvedAt?: string | null;
  closedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  statusHistory?: TicketStatusHistory[];
  assignments?: TicketAssignment[];
}

export interface TicketMessage {
  id: string;
  ticketId: string;
  senderId?: string | null;
  sender?: {
    id: string;
    name: string;
    email: string;
    role: string;
  } | null;
  senderType: SenderType;
  content: string;
  messageType: MessageType;
  isInternal: boolean;
  createdAt: string;
}

export interface KnowledgeArticle {
  id: string;
  title: string;
  slug: string;
  content: string;
  categoryId: string;
  category?: Category;
  status: ArticleStatus;
  tags: string;
  createdById: string;
  createdBy?: {
    id: string;
    name: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface AIChatResponse {
  response: string;
  confidence: number;
  shouldEscalate: boolean;
  escalationReason?: string;
  suggestedCategory?: string;
  suggestedPriority?: string;
  promptTokens: number;
  responseTokens: number;
  model: string;
  provider: string;
}

export interface AIUsageStats {
  summary: {
    totalInteractions: number;
    successfulResponses: number;
    failedResponses: number;
    escalationsTriggered: number;
    escalationRatePercent: number;
    averageLatencyMs: number;
    totalPromptTokens: number;
    totalResponseTokens: number;
  };
  recentInteractions: Array<{
    id: string;
    provider: string;
    model: string;
    promptTokens: number;
    responseTokens: number;
    latencyMs: number;
    success: boolean;
    escalationTriggered: boolean;
    createdAt: string;
  }>;
}

export interface SystemAnalytics {
  overview: {
    totalTickets: number;
    openTickets: number;
    inProgressTickets: number;
    waitingCustomerTickets: number;
    resolvedTickets: number;
    closedTickets: number;
    escalatedTickets: number;
    totalCategories: number;
    totalKnowledgeArticles: number;
  };
  userBreakdown: Array<{ role: string; count: number }>;
  ticketsByCategory: Array<{
    categoryId: string;
    categoryName: string;
    ticketCount: number;
  }>;
}

export interface PaginatedMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  meta?: PaginatedMeta;
  code?: string;
}

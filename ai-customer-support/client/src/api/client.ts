import axios, { AxiosError } from "axios";
import {
  ApiResponse,
  User,
  SupportTicket,
  TicketMessage,
  KnowledgeArticle,
  Category,
  AIChatResponse,
  AIUsageStats,
  SystemAnalytics,
  TicketStatus,
  TicketPriority,
  UserRole,
  UserStatus,
  ArticleStatus,
} from "../types";

// docs/deploy.md tells a deployer to set VITE_API_URL; this client used to read
// only VITE_API_BASE_URL, so following the doc left it pointing at /api.
const API_BASE_URL =
  import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || "/api";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request Interceptor: Attach JWT Token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response Interceptor: Global 401 handling
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiResponse<any>>) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem("token");
      window.dispatchEvent(new Event("auth:unauthorized"));
    }
    return Promise.reject(error);
  }
);

// Helper error parser
export function getErrorMessage(error: any): string {
  if (axios.isAxiosError(error) && error.response?.data?.message) {
    return error.response.data.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "An unexpected error occurred. Please try again.";
}

// API Service Methods
export const authApi = {
  login: (data: { email: string; password: string }) =>
    api.post<ApiResponse<{ user: User; token: string }>>("/auth/login", data),
  register: (data: { name: string; email: string; password: string; role?: UserRole }) =>
    api.post<ApiResponse<{ user: User; token: string }>>("/auth/register", data),
  getMe: () => api.get<ApiResponse<User>>("/auth/me"),
};

export const ticketsApi = {
  getTickets: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: TicketStatus;
    priority?: TicketPriority;
    categoryId?: string;
    assignedAgentId?: string;
  }) => api.get<ApiResponse<SupportTicket[]>>("/tickets", { params }),

  getTicketById: (id: string) => api.get<ApiResponse<SupportTicket>>(`/tickets/${id}`),

  createTicket: (data: {
    subject: string;
    description: string;
    categoryId: string;
    priority?: TicketPriority;
  }) => api.post<ApiResponse<SupportTicket>>("/tickets", data),

  updateTicket: (id: string, data: Partial<SupportTicket>) =>
    api.patch<ApiResponse<SupportTicket>>(`/tickets/${id}`, data),

  updateStatus: (id: string, data: { status: TicketStatus; reason?: string }) =>
    api.patch<ApiResponse<SupportTicket>>(`/tickets/${id}/status`, data),

  resolveTicket: (id: string, reason?: string) =>
    api.post<ApiResponse<SupportTicket>>(`/tickets/${id}/resolve`, { reason }),

  closeTicket: (id: string, reason?: string) =>
    api.post<ApiResponse<SupportTicket>>(`/tickets/${id}/close`, { reason }),

  escalateTicket: (id: string, reason: string) =>
    api.post<ApiResponse<SupportTicket>>(`/tickets/${id}/escalate`, { reason }),

  assignTicket: (id: string, agentId: string) =>
    api.post<ApiResponse<SupportTicket>>(`/tickets/${id}/assign`, { agentId }),

  unassignTicket: (id: string) =>
    api.post<ApiResponse<SupportTicket>>(`/tickets/${id}/unassign`),
};

export const messagesApi = {
  getMessages: (ticketId: string) =>
    api.get<ApiResponse<TicketMessage[]>>(`/tickets/${ticketId}/messages`),

  addMessage: (ticketId: string, content: string) =>
    api.post<ApiResponse<TicketMessage>>(`/tickets/${ticketId}/messages`, { content }),

  addInternalNote: (ticketId: string, content: string) =>
    api.post<ApiResponse<TicketMessage>>(`/tickets/${ticketId}/internal-notes`, { content }),
};

export const knowledgeApi = {
  getPublicArticles: (params?: { page?: number; limit?: number; search?: string; categoryId?: string; tag?: string }) =>
    api.get<ApiResponse<KnowledgeArticle[]>>("/knowledge", { params }),

  getArticleBySlug: (slug: string) => api.get<ApiResponse<KnowledgeArticle>>(`/knowledge/${slug}`),

  getAdminArticles: (params?: { page?: number; limit?: number; search?: string; status?: ArticleStatus; categoryId?: string }) =>
    api.get<ApiResponse<KnowledgeArticle[]>>("/knowledge/admin/all", { params }),

  createArticle: (data: { title: string; slug?: string; content: string; categoryId: string; status?: ArticleStatus; tags?: string[] | string }) =>
    api.post<ApiResponse<KnowledgeArticle>>("/knowledge", data),

  updateArticle: (id: string, data: Partial<Omit<KnowledgeArticle, "tags">> & { tags?: string[] | string }) =>
    api.put<ApiResponse<KnowledgeArticle>>(`/knowledge/${id}`, data),

  publishArticle: (id: string) => api.post<ApiResponse<KnowledgeArticle>>(`/knowledge/${id}/publish`),

  archiveArticle: (id: string) => api.post<ApiResponse<KnowledgeArticle>>(`/knowledge/${id}/archive`),

  deleteArticle: (id: string) => api.delete<ApiResponse<void>>(`/knowledge/${id}`),
};

export const categoriesApi = {
  getCategories: (activeOnly = false) =>
    api.get<ApiResponse<Category[]>>("/categories", { params: { active: activeOnly } }),

  getCategoryById: (id: string) => api.get<ApiResponse<Category>>(`/categories/${id}`),

  createCategory: (data: { name: string; slug?: string; description?: string; active?: boolean }) =>
    api.post<ApiResponse<Category>>("/categories", data),

  updateCategory: (id: string, data: { name?: string; slug?: string; description?: string; active?: boolean }) =>
    api.put<ApiResponse<Category>>(`/categories/${id}`, data),

  deleteCategory: (id: string) => api.delete<ApiResponse<void>>(`/categories/${id}`),
};

export const aiApi = {
  chat: (data: { message: string; conversationId?: string; ticketId?: string }) =>
    api.post<ApiResponse<AIChatResponse>>("/ai/chat", data),
};

export const adminApi = {
  getUsers: (params?: { page?: number; limit?: number; role?: UserRole; search?: string }) =>
    api.get<ApiResponse<User[]>>("/admin/users", { params }),

  getUserById: (id: string) => api.get<ApiResponse<User>>(`/admin/users/${id}`),

  updateUserStatus: (id: string, status: UserStatus) =>
    api.patch<ApiResponse<User>>(`/admin/users/${id}/status`, { status }),

  updateUserRole: (id: string, role: UserRole) =>
    api.patch<ApiResponse<User>>(`/admin/users/${id}/role`, { role }),

  getAIUsage: () => api.get<ApiResponse<AIUsageStats>>("/admin/ai/usage"),

  getAnalytics: () => api.get<ApiResponse<SystemAnalytics>>("/admin/analytics"),
};

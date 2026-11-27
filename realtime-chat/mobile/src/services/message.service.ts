import { apiClient } from './api';
import { Message, ApiSuccessResponse } from '../types';

export interface GetMessagesResult {
  messages: Message[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const messageService = {
  createMessage: async (conversationId: string, content: string): Promise<Message> => {
    const res = await apiClient.post<ApiSuccessResponse<Message>>(
      `/conversations/${conversationId}/messages`,
      { content }
    );
    return res.data.data;
  },

  getMessages: async (
    conversationId: string,
    page: number = 1,
    limit: number = 30
  ): Promise<GetMessagesResult> => {
    const res = await apiClient.get<ApiSuccessResponse<GetMessagesResult>>(
      `/conversations/${conversationId}/messages`,
      {
        params: { page, limit },
      }
    );
    return res.data.data;
  },
};

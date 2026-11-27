import { apiClient } from './api';
import { Conversation, ApiSuccessResponse } from '../types';

export const conversationService = {
  createConversation: async (recipientUserId: string): Promise<Conversation> => {
    const res = await apiClient.post<ApiSuccessResponse<Conversation>>('/conversations', {
      recipientUserId,
    });
    return res.data.data;
  },

  getConversations: async (): Promise<Conversation[]> => {
    const res = await apiClient.get<ApiSuccessResponse<Conversation[]>>('/conversations');
    return res.data.data;
  },

  getConversationById: async (id: string): Promise<Conversation> => {
    const res = await apiClient.get<ApiSuccessResponse<Conversation>>(`/conversations/${id}`);
    return res.data.data;
  },
};

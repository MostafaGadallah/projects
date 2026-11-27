import { api } from './api';
import type { Comment, ApiResponse, PaginationMeta } from '../types';

export interface CreateCommentPayload {
  content: string;
}

export const commentApi = {
  createComment: async (postId: string, payload: CreateCommentPayload): Promise<Comment> => {
    const response = await api.post<ApiResponse<Comment>>(`/posts/${postId}/comments`, payload);
    return response.data.data;
  },

  getComments: async (
    postId: string,
    page: number = 1,
    limit: number = 10
  ): Promise<{ comments: Comment[]; pagination: PaginationMeta }> => {
    const response = await api.get<ApiResponse<Comment[]>>(`/posts/${postId}/comments`, {
      params: { page, limit },
    });
    return {
      comments: response.data.data,
      pagination: response.data.pagination!,
    };
  },

  updateComment: async (id: string, payload: CreateCommentPayload): Promise<Comment> => {
    const response = await api.patch<ApiResponse<Comment>>(`/comments/${id}`, payload);
    return response.data.data;
  },

  deleteComment: async (id: string): Promise<void> => {
    await api.delete(`/comments/${id}`);
  },
};

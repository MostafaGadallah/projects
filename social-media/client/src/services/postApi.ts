import { api } from './api';
import type { Post, ApiResponse, PaginationMeta } from '../types';

export interface CreatePostPayload {
  content: string;
  imageUrl?: string | null;
}

export interface UpdatePostPayload {
  content?: string;
  imageUrl?: string | null;
}

export interface LikeResponseData {
  postId: string;
  isLiked: boolean;
  likeCount: number;
}

export const postApi = {
  createPost: async (payload: CreatePostPayload): Promise<Post> => {
    const response = await api.post<ApiResponse<Post>>('/posts', payload);
    return response.data.data;
  },

  getPost: async (id: string): Promise<Post> => {
    const response = await api.get<ApiResponse<Post>>(`/posts/${id}`);
    return response.data.data;
  },

  updatePost: async (id: string, payload: UpdatePostPayload): Promise<Post> => {
    const response = await api.patch<ApiResponse<Post>>(`/posts/${id}`, payload);
    return response.data.data;
  },

  deletePost: async (id: string): Promise<void> => {
    await api.delete(`/posts/${id}`);
  },

  getFeed: async (
    page: number = 1,
    limit: number = 10
  ): Promise<{ posts: Post[]; pagination: PaginationMeta }> => {
    const response = await api.get<ApiResponse<Post[]>>('/posts/feed', {
      params: { page, limit },
    });
    return {
      posts: response.data.data,
      pagination: response.data.pagination!,
    };
  },

  likePost: async (postId: string): Promise<LikeResponseData> => {
    const response = await api.post<ApiResponse<LikeResponseData>>(`/posts/${postId}/like`);
    return response.data.data;
  },

  unlikePost: async (postId: string): Promise<LikeResponseData> => {
    const response = await api.delete<ApiResponse<LikeResponseData>>(`/posts/${postId}/like`);
    return response.data.data;
  },
};

import { apiClient } from './client';
import { ApiResponse, Course } from '../types';

export interface GetCoursesParams {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  isPublished?: boolean;
}

export const courseApi = {
  getCourses: async (params?: GetCoursesParams): Promise<{ items: Course[]; pagination: ApiResponse<Course[]>['pagination'] }> => {
    const res = await apiClient.get<ApiResponse<Course[]>>('/courses', { params });
    return {
      items: res.data.data,
      pagination: res.data.pagination,
    };
  },

  getCourseById: async (id: string): Promise<Course> => {
    const res = await apiClient.get<ApiResponse<Course>>(`/courses/${id}`);
    return res.data.data;
  },

  createCourse: async (data: { title: string; description: string; categoryId: string; isPublished?: boolean }): Promise<Course> => {
    const res = await apiClient.post<ApiResponse<Course>>('/courses', data);
    return res.data.data;
  },

  updateCourse: async (id: string, data: Partial<{ title: string; description: string; categoryId: string; isPublished: boolean }>): Promise<Course> => {
    const res = await apiClient.put<ApiResponse<Course>>(`/courses/${id}`, data);
    return res.data.data;
  },

  deleteCourse: async (id: string): Promise<void> => {
    await apiClient.delete(`/courses/${id}`);
  },

  togglePublishStatus: async (id: string, isPublished: boolean): Promise<Course> => {
    const res = await apiClient.patch<ApiResponse<Course>>(`/courses/${id}/publish`, { isPublished });
    return res.data.data;
  },
};

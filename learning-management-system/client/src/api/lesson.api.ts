import { apiClient } from './client';
import { ApiResponse, Lesson } from '../types';

export const lessonApi = {
  getLessonsForCourse: async (courseId: string): Promise<Lesson[]> => {
    const res = await apiClient.get<ApiResponse<Lesson[]>>(`/courses/${courseId}/lessons`);
    return res.data.data;
  },

  getLessonById: async (id: string): Promise<Lesson> => {
    const res = await apiClient.get<ApiResponse<Lesson>>(`/lessons/${id}`);
    return res.data.data;
  },

  createLesson: async (courseId: string, data: { title: string; content: string; order?: number }): Promise<Lesson> => {
    const res = await apiClient.post<ApiResponse<Lesson>>(`/courses/${courseId}/lessons`, data);
    return res.data.data;
  },

  updateLesson: async (id: string, data: Partial<{ title: string; content: string; order: number }>): Promise<Lesson> => {
    const res = await apiClient.put<ApiResponse<Lesson>>(`/lessons/${id}`, data);
    return res.data.data;
  },

  deleteLesson: async (id: string): Promise<void> => {
    await apiClient.delete(`/lessons/${id}`);
  },
};

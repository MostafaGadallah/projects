import { apiClient } from './client';
import { ApiResponse, CourseProgress } from '../types';

export const progressApi = {
  markLessonProgress: async (lessonId: string, isCompleted: boolean): Promise<{ lessonProgress: unknown; courseProgress: CourseProgress }> => {
    const res = await apiClient.post<ApiResponse<{ lessonProgress: unknown; courseProgress: CourseProgress }>>(`/lessons/${lessonId}/progress`, { isCompleted });
    return res.data.data;
  },

  getCourseProgress: async (courseId: string): Promise<CourseProgress> => {
    const res = await apiClient.get<ApiResponse<CourseProgress>>(`/courses/${courseId}/progress`);
    return res.data.data;
  },
};

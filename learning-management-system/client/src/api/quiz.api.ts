import { apiClient } from './client';
import { ApiResponse, Quiz, Question, QuizAttempt } from '../types';

export const quizApi = {
  getQuizzesForCourse: async (courseId: string): Promise<Quiz[]> => {
    const res = await apiClient.get<ApiResponse<Quiz[]>>(`/courses/${courseId}/quizzes`);
    return res.data.data;
  },

  getQuizDetails: async (id: string): Promise<Quiz> => {
    const res = await apiClient.get<ApiResponse<Quiz>>(`/quizzes/${id}`);
    return res.data.data;
  },

  createQuiz: async (
    courseId: string,
    data: { title: string; description?: string; passingScore?: number; lessonId?: string }
  ): Promise<Quiz> => {
    const res = await apiClient.post<ApiResponse<Quiz>>(`/courses/${courseId}/quizzes`, data);
    return res.data.data;
  },

  updateQuiz: async (
    id: string,
    data: Partial<{ title: string; description: string; passingScore: number; lessonId: string }>
  ): Promise<Quiz> => {
    const res = await apiClient.put<ApiResponse<Quiz>>(`/quizzes/${id}`, data);
    return res.data.data;
  },

  deleteQuiz: async (id: string): Promise<void> => {
    await apiClient.delete(`/quizzes/${id}`);
  },

  addQuestion: async (
    quizId: string,
    data: { questionText: string; options: string[]; correctAnswer: string; points?: number }
  ): Promise<Question> => {
    const res = await apiClient.post<ApiResponse<Question>>(`/quizzes/${quizId}/questions`, data);
    return res.data.data;
  },

  submitQuizAttempt: async (id: string, answers: Record<string, string>): Promise<QuizAttempt> => {
    const res = await apiClient.post<ApiResponse<QuizAttempt>>(`/quizzes/${id}/submit`, { answers });
    return res.data.data;
  },

  getMyAttempts: async (id: string): Promise<QuizAttempt[]> => {
    const res = await apiClient.get<ApiResponse<QuizAttempt[]>>(`/quizzes/${id}/my-attempts`);
    return res.data.data;
  },
};

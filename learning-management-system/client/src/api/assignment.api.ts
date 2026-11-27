import { apiClient } from './client';
import { ApiResponse, Assignment, Submission } from '../types';

export const assignmentApi = {
  getAssignmentsForCourse: async (courseId: string): Promise<Assignment[]> => {
    const res = await apiClient.get<ApiResponse<Assignment[]>>(`/courses/${courseId}/assignments`);
    return res.data.data;
  },

  createAssignment: async (
    courseId: string,
    data: { title: string; description: string; maxPoints?: number; dueDate?: string; lessonId?: string }
  ): Promise<Assignment> => {
    const res = await apiClient.post<ApiResponse<Assignment>>(`/courses/${courseId}/assignments`, data);
    return res.data.data;
  },

  updateAssignment: async (
    id: string,
    data: Partial<{ title: string; description: string; maxPoints: number; dueDate: string; lessonId: string }>
  ): Promise<Assignment> => {
    const res = await apiClient.put<ApiResponse<Assignment>>(`/assignments/${id}`, data);
    return res.data.data;
  },

  deleteAssignment: async (id: string): Promise<void> => {
    await apiClient.delete(`/assignments/${id}`);
  },

  submitAssignment: async (id: string, content: string): Promise<Submission> => {
    const res = await apiClient.post<ApiResponse<Submission>>(`/assignments/${id}/submit`, { content });
    return res.data.data;
  },

  getMySubmission: async (id: string): Promise<Submission> => {
    const res = await apiClient.get<ApiResponse<Submission>>(`/assignments/${id}/my-submission`);
    return res.data.data;
  },

  gradeSubmission: async (submissionId: string, score: number, feedback?: string): Promise<Submission> => {
    const res = await apiClient.patch<ApiResponse<Submission>>(`/submissions/${submissionId}/grade`, { score, feedback });
    return res.data.data;
  },
};

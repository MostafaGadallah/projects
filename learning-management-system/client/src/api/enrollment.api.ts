import { apiClient } from './client';
import { ApiResponse, Enrollment } from '../types';

export const enrollmentApi = {
  enroll: async (courseId: string): Promise<Enrollment> => {
    const res = await apiClient.post<ApiResponse<Enrollment>>(`/courses/${courseId}/enroll`);
    return res.data.data;
  },

  getMyEnrollments: async (): Promise<Enrollment[]> => {
    const res = await apiClient.get<ApiResponse<Enrollment[]>>('/enrollments/me');
    return res.data.data;
  },
};

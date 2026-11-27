import axios from 'axios';
import { apiClient } from './api';
import type { ApiResponse } from './api';
import type { AnalysisResponseData } from '../types/analysis.types';

export async function uploadResume(
  file: File,
  jobDescription: string
): Promise<ApiResponse<AnalysisResponseData>> {
  const formData = new FormData();
  formData.append('resume', file);
  formData.append('jobDescription', jobDescription);

  try {
    const response = await apiClient.post<ApiResponse<AnalysisResponseData>>(
      '/analysis',
      formData
    );
    return response.data;
  } catch (error: unknown) {
    if (axios.isAxiosError(error) && error.response?.data) {
      return error.response.data as ApiResponse<AnalysisResponseData>;
    }
    return {
      success: false,
      error: {
        code: 'NETWORK_ERROR',
        message: 'Unable to connect to the server. Please check your network and try again.',
      },
    };
  }
}

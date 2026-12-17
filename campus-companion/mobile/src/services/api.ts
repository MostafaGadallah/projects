import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { CONFIG } from '@/constants/config';
import { getItem, removeItem } from '@/storage/storage';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { ApiErrorResponse, ApiResponse } from '@/types/api';
import { User, Course, Assignment, Exam, ScheduleItem, Note, NotificationItem } from '@/types/models';

export const apiClient = axios.create({
  baseURL: CONFIG.API_URL,
  timeout: CONFIG.TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach Auth Token if available
apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    try {
      const token = await getItem<string>(STORAGE_KEYS.AUTH_TOKEN);
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Ignore storage errors
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Format error responses consistently
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorResponse>) => {
    if (error.response?.status === 401) {
      // Clear token on 401 unauthenticated response
      try {
        await removeItem(STORAGE_KEYS.AUTH_TOKEN);
        await removeItem(STORAGE_KEYS.USER_DATA);
      } catch {}
    }
    const formattedError: ApiErrorResponse = {
      success: false,
      message: error.response?.data?.message || error.message || 'An unexpected network error occurred',
      errors: error.response?.data?.errors,
      statusCode: error.response?.status || 500,
    };
    return Promise.reject(formattedError);
  }
);

// The API answers every list as { success, data: { <resource>: [...] } }, while the
// screens read `res.data` as the array itself. Normalise here so a populated account
// is not rendered as an empty one.
const unwrapList = <T,>(payload: unknown, key: string): T[] => {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === 'object' && Array.isArray((payload as Record<string, unknown>)[key])) {
    return (payload as Record<string, T[]>)[key];
  }
  return [];
};

const unwrapOne = <T,>(payload: unknown, key: string): T => {
  if (payload && typeof payload === 'object' && (payload as Record<string, unknown>)[key]) {
    return (payload as Record<string, T>)[key];
  }
  return payload as T;
};

// Auth Service API
export const authApi = {
  login: async (credentials: { email: string; password: string }) => {
    const res = await apiClient.post<ApiResponse<{ token: string; user: User }>>('/auth/login', credentials);
    return res.data;
  },
  register: async (data: { name: string; email: string; password: string; university?: string; major?: string }) => {
    const res = await apiClient.post<ApiResponse<{ token: string; user: User }>>('/auth/register', data);
    return res.data;
  },
  getMe: async () => {
    const res = await apiClient.get<ApiResponse<{ user: User }>>('/auth/me');
    return res.data;
  },
};

// Profile Service API
export const profileApi = {
  getProfile: async () => {
    const res = await apiClient.get<ApiResponse<User>>('/profile');
    return res.data;
  },
  updateProfile: async (data: Partial<User>) => {
    const res = await apiClient.patch<ApiResponse<User>>('/profile', data);
    return res.data;
  },
};

// Courses Service API
export const coursesApi = {
  getCourses: async () => {
    const res = await apiClient.get<ApiResponse<Course[]>>('/courses');
    return { ...res.data, data: unwrapList<Course>(res.data?.data, 'courses') };
  },
  getCourseById: async (id: string) => {
    const res = await apiClient.get<ApiResponse<Course>>(`/courses/${id}`);
    return { ...res.data, data: unwrapOne<Course>(res.data?.data, 'course') };
  },
  createCourse: async (data: Partial<Course>) => {
    const res = await apiClient.post<ApiResponse<Course>>('/courses', data);
    return res.data;
  },
  enroll: async (courseId: string) => {
    const res = await apiClient.post<ApiResponse<any>>(`/courses/${courseId}/enroll`);
    return res.data;
  },
};

// Assignments Service API
export const assignmentsApi = {
  getAssignments: async () => {
    const res = await apiClient.get<ApiResponse<Assignment[]>>('/assignments');
    return { ...res.data, data: unwrapList<Assignment>(res.data?.data, 'assignments') };
  },
  getAssignmentById: async (id: string) => {
    const res = await apiClient.get<ApiResponse<Assignment>>(`/assignments/${id}`);
    return res.data;
  },
  createAssignment: async (data: Partial<Assignment>) => {
    const res = await apiClient.post<ApiResponse<Assignment>>('/assignments', data);
    return res.data;
  },
  updateAssignment: async (id: string, data: Partial<Assignment>) => {
    const res = await apiClient.patch<ApiResponse<Assignment>>(`/assignments/${id}`, data);
    return res.data;
  },
  deleteAssignment: async (id: string) => {
    const res = await apiClient.delete<ApiResponse<any>>(`/assignments/${id}`);
    return res.data;
  },
};

// Exams Service API
export const examsApi = {
  getExams: async () => {
    const res = await apiClient.get<ApiResponse<Exam[]>>('/exams');
    return { ...res.data, data: unwrapList<Exam>(res.data?.data, 'exams') };
  },
  getExamById: async (id: string) => {
    const res = await apiClient.get<ApiResponse<Exam>>(`/exams/${id}`);
    return res.data;
  },
  createExam: async (data: Partial<Exam>) => {
    const res = await apiClient.post<ApiResponse<Exam>>('/exams', data);
    return res.data;
  },
  updateExam: async (id: string, data: Partial<Exam>) => {
    const res = await apiClient.patch<ApiResponse<Exam>>(`/exams/${id}`, data);
    return res.data;
  },
  deleteExam: async (id: string) => {
    const res = await apiClient.delete<ApiResponse<any>>(`/exams/${id}`);
    return res.data;
  },
};

// Schedule Service API
export const scheduleApi = {
  getSchedule: async (dayOfWeek?: string | number) => {
    const params = dayOfWeek !== undefined ? { dayOfWeek } : {};
    const res = await apiClient.get<ApiResponse<ScheduleItem[]>>('/schedule', { params });
    return { ...res.data, data: unwrapList<ScheduleItem>(res.data?.data, 'schedule') };
  },
  getScheduleById: async (id: string) => {
    const res = await apiClient.get<ApiResponse<ScheduleItem>>(`/schedule/${id}`);
    return res.data;
  },
  createScheduleItem: async (data: Partial<ScheduleItem>) => {
    const res = await apiClient.post<ApiResponse<ScheduleItem>>('/schedule', data);
    return res.data;
  },
  updateScheduleItem: async (id: string, data: Partial<ScheduleItem>) => {
    const res = await apiClient.patch<ApiResponse<ScheduleItem>>(`/schedule/${id}`, data);
    return res.data;
  },
  deleteScheduleItem: async (id: string) => {
    const res = await apiClient.delete<ApiResponse<any>>(`/schedule/${id}`);
    return res.data;
  },
};

// Notes Service API
export const notesApi = {
  getNotes: async (courseId?: string) => {
    const params = courseId ? { courseId } : {};
    const res = await apiClient.get<ApiResponse<Note[]>>('/notes', { params });
    return { ...res.data, data: unwrapList<Note>(res.data?.data, 'notes') };
  },
  getNoteById: async (id: string) => {
    const res = await apiClient.get<ApiResponse<Note>>(`/notes/${id}`);
    return res.data;
  },
  createNote: async (data: Partial<Note>) => {
    const res = await apiClient.post<ApiResponse<Note>>('/notes', data);
    return res.data;
  },
  updateNote: async (id: string, data: Partial<Note>) => {
    const res = await apiClient.patch<ApiResponse<Note>>(`/notes/${id}`, data);
    return res.data;
  },
  deleteNote: async (id: string) => {
    const res = await apiClient.delete<ApiResponse<any>>(`/notes/${id}`);
    return res.data;
  },
};

// Notifications Service API
export const notificationsApi = {
  getNotifications: async () => {
    const res = await apiClient.get<ApiResponse<{ notifications: NotificationItem[]; unreadCount: number }>>('/notifications');
    return res.data;
  },
  markAsRead: async (id: string) => {
    const res = await apiClient.patch<ApiResponse<NotificationItem>>(`/notifications/${id}/read`);
    return res.data;
  },
  markAllAsRead: async () => {
    const res = await apiClient.patch<ApiResponse<{ message: string }>>('/notifications/read-all');
    return res.data;
  },
  deleteNotification: async (id: string) => {
    const res = await apiClient.delete<ApiResponse<{ message: string }>>(`/notifications/${id}`);
    return res.data;
  },
};

// AI Study Assistant Service API
export const aiApi = {
  chat: async (message: string) => {
    const res = await apiClient.post<ApiResponse<{ message: string }>>('/ai/chat', { message });
    return res.data;
  },
};

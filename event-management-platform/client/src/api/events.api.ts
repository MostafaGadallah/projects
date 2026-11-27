import { api } from './axios';
import { ApiResponse, EventItem, PaginatedResult } from '../types';

export interface EventQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  startDate?: string;
  endDate?: string;
}

export interface CreateEventPayload {
  title: string;
  description: string;
  location: string;
  startDate: string;
  endDate: string;
  capacity: number;
  categoryId: string;
}

export const eventsApi = {
  listPublic: async (params?: EventQueryParams): Promise<PaginatedResult<EventItem>> => {
    const res = await api.get<ApiResponse<PaginatedResult<EventItem>>>('/events', { params });
    return res.data.data!;
  },

  listMyEvents: async (): Promise<EventItem[]> => {
    const res = await api.get<ApiResponse<EventItem[]>>('/events/my-events');
    return res.data.data!;
  },

  getById: async (id: string): Promise<EventItem> => {
    const res = await api.get<ApiResponse<EventItem>>(`/events/${id}`);
    return res.data.data!;
  },

  create: async (data: CreateEventPayload): Promise<EventItem> => {
    const res = await api.post<ApiResponse<EventItem>>('/events', data);
    return res.data.data!;
  },

  update: async (id: string, data: Partial<CreateEventPayload>): Promise<EventItem> => {
    const res = await api.put<ApiResponse<EventItem>>(`/events/${id}`, data);
    return res.data.data!;
  },

  publish: async (id: string): Promise<EventItem> => {
    const res = await api.post<ApiResponse<EventItem>>(`/events/${id}/publish`);
    return res.data.data!;
  },

  cancel: async (id: string): Promise<EventItem> => {
    const res = await api.post<ApiResponse<EventItem>>(`/events/${id}/cancel`);
    return res.data.data!;
  },
};

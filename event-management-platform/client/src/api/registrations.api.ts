import { api } from './axios';
import { ApiResponse, Registration, Ticket } from '../types';

export interface RegistrationResult {
  registration: Registration;
  ticket: Ticket;
  eventTitle: string;
}

export const registrationsApi = {
  register: async (eventId: string): Promise<RegistrationResult> => {
    const res = await api.post<ApiResponse<RegistrationResult>>(`/events/${eventId}/register`);
    return res.data.data!;
  },

  cancel: async (eventId: string): Promise<Registration> => {
    const res = await api.post<ApiResponse<Registration>>(`/events/${eventId}/cancel-registration`);
    return res.data.data!;
  },

  getMyRegistrations: async (): Promise<Registration[]> => {
    // The server mounts this router at /api/me/registrations and registers the handler at '/me',
    // so the reachable path is /me/registrations/me.
    const res = await api.get<ApiResponse<Registration[]>>('/me/registrations/me');
    return res.data.data!;
  },
};

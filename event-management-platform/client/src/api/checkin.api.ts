import { api } from './axios';
import { ApiResponse, AttendeeItem, CheckInSummary } from '../types';

export interface CheckInResponseData {
  checkInId: string;
  checkedInAt: string;
  ticketCode: string;
  attendee: {
    id: string;
    name: string;
    email: string;
  };
  eventTitle: string;
}

export const checkInApi = {
  performCheckIn: async (eventId: string, ticketCode: string): Promise<CheckInResponseData> => {
    const res = await api.post<ApiResponse<CheckInResponseData>>(`/events/${eventId}/check-in`, { ticketCode });
    return res.data.data!;
  },

  getSummary: async (eventId: string): Promise<CheckInSummary> => {
    const res = await api.get<ApiResponse<CheckInSummary>>(`/events/${eventId}/check-in-summary`);
    return res.data.data!;
  },

  getAttendees: async (eventId: string): Promise<AttendeeItem[]> => {
    const res = await api.get<ApiResponse<AttendeeItem[]>>(`/events/${eventId}/attendees`);
    return res.data.data!;
  },
};

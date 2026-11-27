import { api } from './axios';
import { ApiResponse, Ticket } from '../types';

export interface TicketValidationResult {
  valid: boolean;
  status: string;
  message: string;
  ticketId?: string;
  ticketCode?: string;
  attendeeId?: string;
  attendeeName?: string;
  eventTitle?: string;
  eventId?: string;
  checkedInAt?: string;
}

export const ticketsApi = {
  getMyTickets: async (): Promise<Ticket[]> => {
    const res = await api.get<ApiResponse<Ticket[]>>('/tickets/me');
    return res.data.data!;
  },

  getById: async (id: string): Promise<Ticket> => {
    const res = await api.get<ApiResponse<Ticket>>(`/tickets/${id}`);
    return res.data.data!;
  },

  validate: async (ticketCode: string, eventId?: string): Promise<TicketValidationResult> => {
    const res = await api.post<ApiResponse<TicketValidationResult>>('/tickets/validate', { ticketCode, eventId });
    return res.data.data!;
  },
};

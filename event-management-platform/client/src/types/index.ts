export type Role = 'ATTENDEE' | 'ORGANIZER' | 'ADMIN';
export type EventStatus = 'DRAFT' | 'PUBLISHED' | 'CANCELLED' | 'COMPLETED';
export type RegistrationStatus = 'ACTIVE' | 'CANCELLED';
export type TicketStatus = 'VALID' | 'USED' | 'CANCELLED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
  updatedAt?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  createdAt?: string;
}

export interface EventItem {
  id: string;
  title: string;
  description: string;
  location: string;
  startDate: string;
  endDate: string;
  capacity: number;
  status: EventStatus;
  organizerId: string;
  categoryId: string;
  createdAt: string;
  updatedAt?: string;
  category?: Category;
  organizer?: {
    id: string;
    name: string;
    email?: string;
  };
  activeRegistrationsCount?: number;
  availableCapacity?: number;
}

export interface Ticket {
  id: string;
  registrationId: string;
  ticketCode: string;
  status: TicketStatus;
  issuedAt: string;
  qrCodeDataUrl?: string;
  checkIn?: {
    checkedInAt: string;
    checkedInBy?: string;
  };
  registration?: {
    id: string;
    userId: string;
    eventId: string;
    status: RegistrationStatus;
    user?: User;
    event?: EventItem;
  };
}

export interface Registration {
  id: string;
  userId: string;
  eventId: string;
  status: RegistrationStatus;
  registeredAt: string;
  cancelledAt?: string;
  event?: EventItem;
  ticket?: Ticket;
}

export interface CheckInSummary {
  eventId: string;
  eventTitle: string;
  capacity: number;
  totalRegistrations: number;
  activeRegistrations: number;
  cancelledRegistrations: number;
  checkedIn: number;
  notCheckedIn: number;
  occupancyRate: number;
}

export interface AttendeeItem {
  registrationId: string;
  registrationStatus: RegistrationStatus;
  registeredAt: string;
  attendee: {
    id: string;
    name: string;
    email: string;
  };
  ticket?: {
    id: string;
    ticketCode: string;
    status: TicketStatus;
    checkIn?: {
      checkedInAt: string;
    };
  };
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

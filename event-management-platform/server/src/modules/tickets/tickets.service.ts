import { prisma } from '../../config/prisma';
import { generateQrCodeDataUrl } from '../../utils/qr';
import { NotFoundError, ForbiddenError, BadRequestError } from '../../utils/errors';
import { ValidateTicketInput } from './tickets.validator';

export class TicketsService {
  static async getMyTickets(userId: string) {
    const tickets = await prisma.ticket.findMany({
      where: {
        registration: { userId },
      },
      orderBy: { issuedAt: 'desc' },
      include: {
        registration: {
          include: {
            event: {
              select: {
                id: true,
                title: true,
                description: true,
                location: true,
                startDate: true,
                endDate: true,
                status: true,
              },
            },
          },
        },
        checkIn: true,
      },
    });

    // Attach QR Data URL for each valid ticket
    const ticketsWithQr = await Promise.all(
      tickets.map(async (t) => {
        const qrCodeDataUrl = await generateQrCodeDataUrl(t.ticketCode);
        return {
          ...t,
          qrCodeDataUrl,
        };
      })
    );

    return ticketsWithQr;
  }

  static async getById(ticketId: string, userId: string, userRole: string) {
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        registration: {
          include: {
            user: { select: { id: true, name: true, email: true } },
            event: true,
          },
        },
        checkIn: true,
      },
    });

    if (!ticket) {
      throw new NotFoundError('Ticket not found', 'TICKET_NOT_FOUND');
    }

    const isOwner = ticket.registration.userId === userId;
    const isOrganizer = ticket.registration.event.organizerId === userId;
    const isAdmin = userRole === 'ADMIN';

    if (!isOwner && !isOrganizer && !isAdmin) {
      throw new ForbiddenError('You are not authorized to view this ticket', 'TICKET_ACCESS_DENIED');
    }

    const qrCodeDataUrl = await generateQrCodeDataUrl(ticket.ticketCode);

    return {
      ...ticket,
      qrCodeDataUrl,
    };
  }

  static async validateTicket(input: ValidateTicketInput, requesterId: string, requesterRole: string) {
    const ticket = await prisma.ticket.findUnique({
      where: { ticketCode: input.ticketCode },
      include: {
        registration: {
          include: {
            user: { select: { id: true, name: true, email: true } },
            event: true,
          },
        },
        checkIn: true,
      },
    });

    if (!ticket) {
      throw new NotFoundError('Ticket code is invalid or does not exist', 'INVALID_TICKET');
    }

    const event = ticket.registration.event;

    // Optional event boundary check
    if (input.eventId && input.eventId !== event.id) {
      throw new BadRequestError('Ticket belongs to a different event', 'TICKET_EVENT_MISMATCH');
    }

    // Authorization check: Requester must be event organizer, admin, or assigned staff
    const isOrganizer = event.organizerId === requesterId;
    const isAdmin = requesterRole === 'ADMIN';
    const isStaff = await prisma.eventStaff.findFirst({
      where: { eventId: event.id, userId: requesterId },
    });

    if (!isOrganizer && !isAdmin && !isStaff) {
      throw new ForbiddenError(
        'You are not authorized to validate tickets for this event',
        'CHECK_IN_UNAUTHORIZED'
      );
    }

    // Check registration status
    if (ticket.registration.status !== 'ACTIVE') {
      throw new BadRequestError('Associated registration has been cancelled', 'REGISTRATION_CANCELLED');
    }

    // Check ticket status
    if (ticket.status === 'CANCELLED') {
      throw new BadRequestError('Ticket has been cancelled', 'TICKET_CANCELLED');
    }

    if (ticket.status === 'USED' || ticket.checkIn) {
      return {
        valid: false,
        status: 'USED',
        message: 'Ticket has already been checked in',
        ticketCode: ticket.ticketCode,
        attendeeName: ticket.registration.user.name,
        eventTitle: event.title,
        checkedInAt: ticket.checkIn?.checkedInAt,
      };
    }

    return {
      valid: true,
      status: 'VALID',
      message: 'Ticket is valid for check-in',
      ticketId: ticket.id,
      ticketCode: ticket.ticketCode,
      attendeeId: ticket.registration.userId,
      attendeeName: ticket.registration.user.name,
      eventTitle: event.title,
      eventId: event.id,
    };
  }
}

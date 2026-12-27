import { prisma } from '../../config/prisma';
import { NotFoundError, BadRequestError, ConflictError, ForbiddenError } from '../../utils/errors';
import { CheckInInput } from './checkin.validator';
import { runInQueue } from '../../utils/keyedQueue';

function isUniqueTicketViolation(err: unknown): boolean {
  const prismaError = err as { code?: string; meta?: { target?: string[] | string } };
  if (prismaError?.code !== 'P2002') return false;
  const target = prismaError.meta?.target;
  const fields = Array.isArray(target) ? target.join(',') : String(target ?? '');
  return fields === '' || fields.includes('ticketId') || fields.includes('ticket_id');
}

export class CheckInService {
  static async performCheckIn(eventId: string, input: CheckInInput, requesterId: string, requesterRole: string) {
    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });

    if (!event) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    // Ownership & authorization check
    const isOrganizer = event.organizerId === requesterId;
    const isAdmin = requesterRole === 'ADMIN';
    const isStaff = await prisma.eventStaff.findFirst({
      where: { eventId, userId: requesterId },
    });

    if (!isOrganizer && !isAdmin && !isStaff) {
      throw new ForbiddenError(
        'You are not authorized to perform check-in for this event',
        'CHECK_IN_UNAUTHORIZED'
      );
    }

    // Two staff scanning the same ticket at the same moment both read an
    // unchecked ticket and then wait on each other's SQLite transaction until
    // Prisma times them out, which surfaced as a 500. Scans of one ticket now
    // run one at a time, so the later ones get the same answer a sequential
    // second scan gets: already checked in.
    return runInQueue(input.ticketCode.trim().toUpperCase(), async () => {
      try {
        return await CheckInService.runCheckIn(eventId, input, requesterId, event.title);
      } catch (err) {
        if (isUniqueTicketViolation(err)) {
          throw new ConflictError('Ticket was already checked in', 'TICKET_ALREADY_USED');
        }
        throw err;
      }
    });
  }

  private static async runCheckIn(eventId: string, input: CheckInInput, requesterId: string, eventTitle: string) {
    return prisma.$transaction(async (tx) => {
      const ticket = await tx.ticket.findUnique({
        where: { ticketCode: input.ticketCode },
        include: {
          registration: {
            include: {
              user: { select: { id: true, name: true, email: true } },
            },
          },
          checkIn: true,
        },
      });

      if (!ticket) {
        throw new NotFoundError('Invalid ticket code', 'INVALID_TICKET');
      }

      if (ticket.registration.eventId !== eventId) {
        throw new BadRequestError('Ticket does not belong to this event', 'TICKET_EVENT_MISMATCH');
      }

      if (ticket.registration.status !== 'ACTIVE') {
        throw new BadRequestError('Associated registration has been cancelled', 'REGISTRATION_CANCELLED');
      }

      if (ticket.status === 'CANCELLED') {
        throw new BadRequestError('Ticket has been cancelled', 'TICKET_CANCELLED');
      }

      // Rule 10 & Double Check-In Protection
      if (ticket.status === 'USED' || ticket.checkIn) {
        throw new ConflictError(
          `Ticket was already checked in on ${ticket.checkIn?.checkedInAt.toISOString() || 'a previous scan'}`,
          'TICKET_ALREADY_USED'
        );
      }

      // Create CheckIn record
      const checkIn = await tx.checkIn.create({
        data: {
          ticketId: ticket.id,
          checkedInBy: requesterId,
        },
      });

      // Update ticket status to USED
      await tx.ticket.update({
        where: { id: ticket.id },
        data: { status: 'USED' },
      });

      await tx.activityLog.create({
        data: {
          eventId,
          userId: requesterId,
          action: 'CHECK_IN_COMPLETED',
          details: JSON.stringify({
            ticketCode: ticket.ticketCode,
            attendeeId: ticket.registration.userId,
          }),
        },
      });

      return {
        checkInId: checkIn.id,
        checkedInAt: checkIn.checkedInAt,
        ticketCode: ticket.ticketCode,
        attendee: ticket.registration.user,
        eventTitle,
      };
    });
  }

  static async getCheckInSummary(eventId: string, requesterId: string, requesterRole: string) {
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    const isOrganizer = event.organizerId === requesterId;
    const isAdmin = requesterRole === 'ADMIN';
    const isStaff = await prisma.eventStaff.findFirst({ where: { eventId, userId: requesterId } });

    if (!isOrganizer && !isAdmin && !isStaff) {
      throw new ForbiddenError('Not authorized to access check-in summary', 'EVENT_ACCESS_DENIED');
    }

    const [totalRegistrations, activeRegistrations, checkedIn, cancelledRegistrations] = await Promise.all([
      prisma.registration.count({ where: { eventId } }),
      prisma.registration.count({ where: { eventId, status: 'ACTIVE' } }),
      prisma.ticket.count({
        where: {
          registration: { eventId, status: 'ACTIVE' },
          status: 'USED',
        },
      }),
      prisma.registration.count({ where: { eventId, status: 'CANCELLED' } }),
    ]);

    const notCheckedIn = activeRegistrations - checkedIn;

    return {
      eventId: event.id,
      eventTitle: event.title,
      capacity: event.capacity,
      totalRegistrations,
      activeRegistrations,
      cancelledRegistrations,
      checkedIn,
      notCheckedIn,
      occupancyRate: activeRegistrations > 0 ? Number(((checkedIn / activeRegistrations) * 100).toFixed(1)) : 0,
    };
  }

  static async getAttendees(eventId: string, requesterId: string, requesterRole: string) {
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    const isOrganizer = event.organizerId === requesterId;
    const isAdmin = requesterRole === 'ADMIN';
    const isStaff = await prisma.eventStaff.findFirst({ where: { eventId, userId: requesterId } });

    if (!isOrganizer && !isAdmin && !isStaff) {
      throw new ForbiddenError('Not authorized to view attendee list', 'EVENT_ACCESS_DENIED');
    }

    const registrations = await prisma.registration.findMany({
      where: { eventId },
      orderBy: { registeredAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true } },
        ticket: {
          select: {
            id: true,
            ticketCode: true,
            status: true,
            checkIn: { select: { checkedInAt: true, checkedInBy: true } },
          },
        },
      },
    });

    return registrations.map((r) => ({
      registrationId: r.id,
      registrationStatus: r.status,
      registeredAt: r.registeredAt,
      attendee: r.user,
      ticket: r.ticket,
    }));
  }
}

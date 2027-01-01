import { prisma } from '../../config/prisma';
import { generateTicketCode } from '../../utils/qr';
import { NotFoundError, BadRequestError, ConflictError, ForbiddenError } from '../../utils/errors';

// SQLite answers one write transaction at a time, so two registrations that
// arrive together used to hold each other's lock until both timed out and
// answered 500. Registrations for one event now run one after the other: the
// second one reaches the capacity check after the first has committed.
const eventQueues = new Map<string, Promise<unknown>>();

const withEventQueue = <T>(eventId: string, work: () => Promise<T>): Promise<T> => {
  const previous = eventQueues.get(eventId) ?? Promise.resolve();
  const run = previous.then(work, work);
  eventQueues.set(
    eventId,
    run.then(
      () => undefined,
      () => undefined
    )
  );
  return run;
};

export class RegistrationsService {
  static async registerForEvent(userId: string, eventId: string) {
    return withEventQueue(eventId, () => RegistrationsService.registerOnce(userId, eventId));
  }

  private static async registerOnce(userId: string, eventId: string) {
    return prisma.$transaction(async (tx) => {
      // 1. Lock/Fetch Event details
      const event = await tx.event.findUnique({
        where: { id: eventId },
      });

      if (!event) {
        throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
      }

      // Rule 1: Cannot register for unpublished/cancelled event
      if (event.status !== 'PUBLISHED') {
        throw new BadRequestError(
          `Cannot register for an event in ${event.status} status`,
          'EVENT_NOT_PUBLISHED'
        );
      }

      // Check if event has ended
      if (new Date(event.endDate) < new Date()) {
        throw new BadRequestError('Event registration has closed', 'REGISTRATION_CLOSED');
      }

      // Rule 2: Cannot register twice for the same event
      const existingRegistration = await tx.registration.findFirst({
        where: {
          userId,
          eventId,
          status: 'ACTIVE',
        },
      });

      if (existingRegistration) {
        throw new ConflictError(
          'You already have an active registration for this event',
          'ALREADY_REGISTERED'
        );
      }

      // Rule 3 & 13: Enforce capacity atomically within transaction
      const activeCount = await tx.registration.count({
        where: {
          eventId,
          status: 'ACTIVE',
        },
      });

      if (activeCount >= event.capacity) {
        throw new ConflictError(
          'This event has reached its maximum configured capacity',
          'EVENT_FULL'
        );
      }

      // Create Registration
      const registration = await tx.registration.create({
        data: {
          userId,
          eventId,
          status: 'ACTIVE',
        },
      });

      // Generate Ticket with unpredictable ticket code
      const ticketCode = generateTicketCode();
      const ticket = await tx.ticket.create({
        data: {
          registrationId: registration.id,
          ticketCode,
          status: 'VALID',
        },
      });

      // Log Activity
      await tx.activityLog.create({
        data: {
          eventId,
          userId,
          action: 'REGISTRATION_CREATED',
          details: JSON.stringify({ registrationId: registration.id, ticketCode }),
        },
      });

      return {
        registration,
        ticket,
        eventTitle: event.title,
      };
    });
  }

  static async cancelRegistration(userId: string, eventId: string) {
    return prisma.$transaction(async (tx) => {
      const registration = await tx.registration.findFirst({
        where: {
          userId,
          eventId,
          status: 'ACTIVE',
        },
        include: { ticket: true },
      });

      if (!registration) {
        throw new NotFoundError(
          'No active registration found for this event',
          'REGISTRATION_NOT_FOUND'
        );
      }

      // A scanned ticket means the person is at the event. Cancelling after that
      // took someone standing in the room out of the attendance count while the
      // check-in row still said they arrived.
      if (registration.ticket?.status === 'USED') {
        throw new ConflictError(
          'This ticket has already been checked in at the event, so the registration cannot be cancelled',
          'ALREADY_CHECKED_IN'
        );
      }

      // Update registration status
      const updatedRegistration = await tx.registration.update({
        where: { id: registration.id },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
        },
      });

      // Cancel associated ticket
      if (registration.ticket) {
        await tx.ticket.update({
          where: { id: registration.ticket.id },
          data: { status: 'CANCELLED' },
        });
      }

      await tx.activityLog.create({
        data: {
          eventId,
          userId,
          action: 'REGISTRATION_CANCELLED',
          details: JSON.stringify({ registrationId: registration.id }),
        },
      });

      return updatedRegistration;
    });
  }

  static async listMyRegistrations(userId: string) {
    return prisma.registration.findMany({
      where: { userId },
      orderBy: { registeredAt: 'desc' },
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
            category: { select: { name: true } },
          },
        },
        ticket: {
          select: {
            id: true,
            ticketCode: true,
            status: true,
            issuedAt: true,
            checkIn: {
              select: { checkedInAt: true },
            },
          },
        },
      },
    });
  }
}

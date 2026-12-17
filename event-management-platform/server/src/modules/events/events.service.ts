import { prisma } from '../../config/prisma';
import { CreateEventInput, UpdateEventInput, QueryEventsInput } from './events.validator';
import { NotFoundError, ForbiddenError, BadRequestError, ConflictError } from '../../utils/errors';
import { PaginatedResult } from '../../types';

export class EventsService {
  static async create(organizerId: string, input: CreateEventInput) {
    const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
    if (!category) {
      throw new BadRequestError('Specified category does not exist', 'CATEGORY_NOT_FOUND');
    }

    const event = await prisma.event.create({
      data: {
        title: input.title,
        description: input.description,
        location: input.location,
        startDate: new Date(input.startDate),
        endDate: new Date(input.endDate),
        capacity: input.capacity,
        status: 'DRAFT',
        organizerId,
        categoryId: input.categoryId,
      },
      include: {
        category: true,
        organizer: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    await prisma.activityLog.create({
      data: {
        eventId: event.id,
        userId: organizerId,
        action: 'EVENT_CREATED',
        details: JSON.stringify({ title: event.title, status: event.status }),
      },
    });

    return event;
  }

  static async listPublic(query: QueryEventsInput): Promise<PaginatedResult<any>> {
    const { page, limit, search, categoryId, startDate, endDate } = query;
    const skip = (page - 1) * limit;

    const where: any = {
      status: 'PUBLISHED',
    };

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
        { location: { contains: search } },
      ];
    }

    if (startDate) {
      where.startDate = { gte: new Date(startDate) };
    }

    if (endDate) {
      where.endDate = { lte: new Date(endDate) };
    }

    const [items, total] = await Promise.all([
      prisma.event.findMany({
        where,
        skip,
        take: limit,
        orderBy: { startDate: 'asc' },
        include: {
          category: true,
          organizer: {
            select: { id: true, name: true },
          },
          _count: {
            select: {
              registrations: {
                where: { status: 'ACTIVE' },
              },
            },
          },
        },
      }),
      prisma.event.count({ where }),
    ]);

    const formattedItems = items.map((item) => ({
      ...item,
      activeRegistrationsCount: item._count.registrations,
      availableCapacity: Math.max(0, item.capacity - item._count.registrations),
    }));

    return {
      items: formattedItems,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async listMyEvents(organizerId: string): Promise<any[]> {
    const events = await prisma.event.findMany({
      where: { organizerId },
      orderBy: { createdAt: 'desc' },
      include: {
        category: true,
        _count: {
          select: {
            registrations: {
              where: { status: 'ACTIVE' },
            },
          },
        },
      },
    });

    // Same shape as the public listing: the dashboard reads these two fields.
    return events.map((event) => ({
      ...event,
      activeRegistrationsCount: event._count.registrations,
      availableCapacity: Math.max(0, event.capacity - event._count.registrations),
    }));
  }

  static async getById(id: string, user?: { id: string; role: string }) {
    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        category: true,
        organizer: {
          select: { id: true, name: true, email: true },
        },
        _count: {
          select: {
            registrations: {
              where: { status: 'ACTIVE' },
            },
          },
        },
      },
    });

    if (!event) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    // Unauthenticated or regular attendee can only view PUBLISHED events
    const isOwner = user && event.organizerId === user.id;
    const isAdmin = user && user.role === 'ADMIN';

    if (event.status !== 'PUBLISHED' && !isOwner && !isAdmin) {
      throw new ForbiddenError('Private or draft event cannot be accessed', 'EVENT_ACCESS_DENIED');
    }

    return {
      ...event,
      activeRegistrationsCount: event._count.registrations,
      availableCapacity: Math.max(0, event.capacity - event._count.registrations),
    };
  }

  static async update(id: string, userId: string, userRole: string, input: UpdateEventInput) {
    const event = await this.getById(id, { id: userId, role: userRole });

    if (event.organizerId !== userId && userRole !== 'ADMIN') {
      throw new ForbiddenError('You can only update events you own', 'EVENT_OWNERSHIP_REQUIRED');
    }

    if (input.categoryId) {
      const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
      if (!category) {
        throw new BadRequestError('Specified category does not exist', 'CATEGORY_NOT_FOUND');
      }
    }

    // Creation checks the date order, but an update could move one side past the
    // other and leave an event that ends before it starts.
    const nextStart = input.startDate ? new Date(input.startDate) : new Date(event.startDate);
    const nextEnd = input.endDate ? new Date(input.endDate) : new Date(event.endDate);
    if (nextEnd <= nextStart) {
      throw new BadRequestError('End date must be after start date', 'INVALID_EVENT_DATES');
    }

    // Shrinking below the people already holding a seat would leave the event
    // over capacity with no signal that it happened.
    if (input.capacity !== undefined && input.capacity < event.activeRegistrationsCount) {
      throw new ConflictError(
        `This event already has ${event.activeRegistrationsCount} active registration(s), so capacity cannot be lower than that`,
        'CAPACITY_BELOW_REGISTRATIONS'
      );
    }

    const updatedEvent = await prisma.event.update({
      where: { id },
      data: {
        ...(input.title && { title: input.title }),
        ...(input.description && { description: input.description }),
        ...(input.location && { location: input.location }),
        ...(input.startDate && { startDate: new Date(input.startDate) }),
        ...(input.endDate && { endDate: new Date(input.endDate) }),
        ...(input.capacity !== undefined && { capacity: input.capacity }),
        ...(input.categoryId && { categoryId: input.categoryId }),
      },
      include: {
        category: true,
      },
    });

    await prisma.activityLog.create({
      data: {
        eventId: id,
        userId,
        action: 'EVENT_UPDATED',
        details: JSON.stringify(input),
      },
    });

    return updatedEvent;
  }

  static async publish(id: string, userId: string, userRole: string) {
    const event = await this.getById(id, { id: userId, role: userRole });

    if (event.organizerId !== userId && userRole !== 'ADMIN') {
      throw new ForbiddenError('You can only publish events you own', 'EVENT_OWNERSHIP_REQUIRED');
    }

    // Only a draft can be published. Without this a cancelled event could be put
    // back on sale, and an already published one would silently re-publish.
    if (event.status === 'CANCELLED') {
      throw new BadRequestError('A cancelled event cannot be published again', 'EVENT_CANCELLED');
    }
    if (event.status === 'PUBLISHED') {
      throw new ConflictError('This event is already published', 'EVENT_ALREADY_PUBLISHED');
    }

    if (event.capacity <= 0) {
      throw new BadRequestError('Event capacity must be greater than zero to publish', 'INVALID_CAPACITY');
    }

    if (new Date(event.endDate) <= new Date(event.startDate)) {
      throw new BadRequestError('Event end date must be after start date', 'INVALID_EVENT_DATES');
    }

    const publishedEvent = await prisma.event.update({
      where: { id },
      data: { status: 'PUBLISHED' },
      include: { category: true },
    });

    await prisma.activityLog.create({
      data: {
        eventId: id,
        userId,
        action: 'EVENT_PUBLISHED',
      },
    });

    return publishedEvent;
  }

  static async cancel(id: string, userId: string, userRole: string) {
    const event = await this.getById(id, { id: userId, role: userRole });

    if (event.organizerId !== userId && userRole !== 'ADMIN') {
      throw new ForbiddenError('You can only cancel events you own', 'EVENT_OWNERSHIP_REQUIRED');
    }

    const cancelledEvent = await prisma.$transaction(async (tx) => {
      const updated = await tx.event.update({
        where: { id },
        data: { status: 'CANCELLED' },
      });

      // Update associated tickets status to CANCELLED so they cannot be checked in
      await tx.ticket.updateMany({
        where: {
          registration: { eventId: id },
        },
        data: { status: 'CANCELLED' },
      });

      // The registrations themselves have to end too. They stayed ACTIVE, so the
      // attendee list kept showing people as registered for an event that is off.
      await tx.registration.updateMany({
        where: { eventId: id, status: 'ACTIVE' },
        data: { status: 'CANCELLED' },
      });

      await tx.activityLog.create({
        data: {
          eventId: id,
          userId,
          action: 'EVENT_CANCELLED',
        },
      });

      return updated;
    });

    return cancelledEvent;
  }
}

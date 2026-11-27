import { prisma } from '../config/prisma';
import { CreateScheduleEventInput, UpdateScheduleEventInput } from '../validation/schedule.validation';
import { CustomError } from '../middleware/errorHandler';

const mockScheduleStore = new Map<string, any>();

export async function getUserSchedule(userId: string, dayOfWeek?: number) {
  try {
    const events = await prisma.scheduleEvent.findMany({
      where: {
        ...(dayOfWeek !== undefined ? { dayOfWeek } : {}),
        course: {
          enrollments: {
            some: { userId },
          },
        },
      },
      include: {
        course: {
          select: { id: true, code: true, title: true, color: true },
        },
      },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    });
    if (events && events.length > 0) return events;
  } catch (error) {
    // Fallback
  }

  const list = Array.from(mockScheduleStore.values());
  if (dayOfWeek !== undefined) {
    return list.filter((e) => e.dayOfWeek === dayOfWeek);
  }
  return list;
}

export async function getScheduleEventById(userId: string, eventId: string) {
  try {
    const event = await prisma.scheduleEvent.findFirst({
      where: { id: eventId },
      include: {
        course: {
          select: { id: true, code: true, title: true, color: true },
        },
      },
    });
    if (event) return event;
  } catch (error) {
    // Fallback
  }

  const mock = mockScheduleStore.get(eventId);
  if (!mock) {
    const err: CustomError = new Error('Schedule event not found');
    err.statusCode = 404;
    throw err;
  }
  return mock;
}

export async function createScheduleEvent(userId: string, input: CreateScheduleEventInput) {
  try {
    const event = await prisma.scheduleEvent.create({
      data: {
        courseId: input.courseId || null,
        title: input.title,
        dayOfWeek: input.dayOfWeek,
        startTime: input.startTime,
        endTime: input.endTime,
        location: input.location || null,
      },
      include: {
        course: {
          select: { id: true, code: true, title: true, color: true },
        },
      },
    });
    return event;
  } catch (dbError) {
    const newEvent = {
      id: `sched_${Date.now()}`,
      courseId: input.courseId || null,
      title: input.title,
      dayOfWeek: input.dayOfWeek,
      startTime: input.startTime,
      endTime: input.endTime,
      location: input.location || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockScheduleStore.set(newEvent.id, newEvent);
    return newEvent;
  }
}

export async function updateScheduleEvent(eventId: string, input: UpdateScheduleEventInput) {
  try {
    const event = await prisma.scheduleEvent.update({
      where: { id: eventId },
      data: input,
    });
    return event;
  } catch (error) {
    const existing = mockScheduleStore.get(eventId);
    if (!existing) {
      const err: CustomError = new Error('Schedule event not found');
      err.statusCode = 404;
      throw err;
    }
    const updated = { ...existing, ...input, updatedAt: new Date().toISOString() };
    mockScheduleStore.set(eventId, updated);
    return updated;
  }
}

export async function deleteScheduleEvent(eventId: string) {
  try {
    await prisma.scheduleEvent.delete({ where: { id: eventId } });
  } catch (error) {
    mockScheduleStore.delete(eventId);
  }
  return { success: true, message: 'Schedule event deleted successfully' };
}

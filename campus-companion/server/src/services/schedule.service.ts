import { prisma } from '../config/prisma';
import { CreateScheduleEventInput, UpdateScheduleEventInput } from '../validation/schedule.validation';
import { httpError } from '../utils/errors';
import { getCourseRole, requireCourseInstructor } from './access';

const courseSummary = { select: { id: true, code: true, title: true, color: true } };

/** A course's timetable for its members, plus the events a user made for themselves. */
function visibleTo(userId: string) {
  return {
    OR: [{ userId }, { userId: null, course: { enrollments: { some: { userId } } } }],
  };
}

export async function getUserSchedule(userId: string, dayOfWeek?: number) {
  return prisma.scheduleEvent.findMany({
    where: {
      ...(dayOfWeek !== undefined ? { dayOfWeek } : {}),
      ...visibleTo(userId),
    },
    include: { course: courseSummary },
    orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
  });
}

export async function getScheduleEventById(userId: string, eventId: string) {
  const event = await prisma.scheduleEvent.findFirst({
    where: { id: eventId, ...visibleTo(userId) },
    include: { course: courseSummary },
  });

  if (!event) throw httpError(404, 'Schedule event not found');
  return event;
}

export async function createScheduleEvent(userId: string, input: CreateScheduleEventInput) {
  // A class belongs to its course; anything else belongs to the user who added it.
  if (input.courseId) await requireCourseInstructor(userId, input.courseId);

  return prisma.scheduleEvent.create({
    data: {
      userId: input.courseId ? null : userId,
      courseId: input.courseId || null,
      title: input.title,
      dayOfWeek: input.dayOfWeek,
      startTime: input.startTime,
      endTime: input.endTime,
      location: input.location || null,
    },
    include: { course: courseSummary },
  });
}

async function requireScheduleWrite(userId: string, eventId: string) {
  const event = await prisma.scheduleEvent.findUnique({
    where: { id: eventId },
    select: { id: true, userId: true, courseId: true, startTime: true, endTime: true },
  });

  if (!event) throw httpError(404, 'Schedule event not found');
  if (event.userId === userId) return event;
  if (!event.courseId) throw httpError(404, 'Schedule event not found');

  const role = await getCourseRole(userId, event.courseId);
  if (role === 'instructor') return event;
  if (role) throw httpError(403, 'Only the course instructor can change that class');
  throw httpError(404, 'Schedule event not found');
}

export async function updateScheduleEvent(userId: string, eventId: string, input: UpdateScheduleEventInput) {
  const existing = await requireScheduleWrite(userId, eventId);
  if (input.courseId) await requireCourseInstructor(userId, input.courseId);

  // A partial update carries one end of the window, so the check has to be made
  // against the other end the event already has.
  const nextStart = input.startTime ?? existing.startTime;
  const nextEnd = input.endTime ?? existing.endTime;
  if (nextEnd <= nextStart) {
    throw httpError(400, 'End time must be after the start time');
  }

  return prisma.scheduleEvent.update({
    where: { id: eventId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.dayOfWeek !== undefined ? { dayOfWeek: input.dayOfWeek } : {}),
      ...(input.startTime !== undefined ? { startTime: input.startTime } : {}),
      ...(input.endTime !== undefined ? { endTime: input.endTime } : {}),
      ...(input.location !== undefined ? { location: input.location } : {}),
      // A class belongs to its course and nothing else: keeping the author on it
      // left the class visible only to the instructor who moved it there.
      ...(input.courseId !== undefined
        ? { courseId: input.courseId, userId: input.courseId ? null : userId }
        : {}),
    },
    include: { course: courseSummary },
  });
}

export async function deleteScheduleEvent(userId: string, eventId: string) {
  await requireScheduleWrite(userId, eventId);
  await prisma.scheduleEvent.delete({ where: { id: eventId } });
  return { success: true, message: 'Schedule event deleted successfully' };
}

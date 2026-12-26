import { describe, it, expect } from 'vitest';
import { registerValidationSchema, loginValidationSchema } from '../src/validation/auth.validation';
import { createCourseValidationSchema, updateCourseValidationSchema } from '../src/validation/course.validation';
import { createExamValidationSchema } from '../src/validation/exam.validation';
import { createAssignmentValidationSchema } from '../src/validation/assignment.validation';
import { createNoteValidationSchema, updateNoteValidationSchema } from '../src/validation/note.validation';
import { updateProfileValidationSchema } from '../src/validation/profile.validation';
import { createScheduleEventValidationSchema } from '../src/validation/schedule.validation';

describe('auth validation', () => {
  it('accepts a registration with the optional academic fields', () => {
    const result = registerValidationSchema.safeParse({
      name: 'Nour Hassan',
      email: 'nour@example.edu',
      password: 'secret123',
      university: 'Cairo University',
      major: 'Computer Science',
      yearOfStudy: 3,
    });
    expect(result.success).toBe(true);
  });

  it('accepts a registration without the optional fields', () => {
    expect(registerValidationSchema.safeParse({ name: 'Omar Adel', email: 'omar@example.edu', password: 'secret123' }).success).toBe(true);
  });

  it('rejects a one-character name and a malformed email', () => {
    expect(registerValidationSchema.safeParse({ name: 'N', email: 'nour@example.edu', password: 'secret123' }).success).toBe(false);
    expect(registerValidationSchema.safeParse({ name: 'Nour', email: 'nour.example.edu', password: 'secret123' }).success).toBe(false);
  });

  it('rejects a short password and an out-of-range year of study', () => {
    expect(registerValidationSchema.safeParse({ name: 'Nour', email: 'nour@example.edu', password: '12345' }).success).toBe(false);
    expect(registerValidationSchema.safeParse({ name: 'Nour', email: 'nour@example.edu', password: 'secret123', yearOfStudy: 8 }).success).toBe(false);
  });

  it('requires both fields on login', () => {
    expect(loginValidationSchema.safeParse({ email: 'nour@example.edu', password: 'secret123' }).success).toBe(true);
    expect(loginValidationSchema.safeParse({ email: 'nour@example.edu', password: '' }).success).toBe(false);
    expect(loginValidationSchema.safeParse({ email: '', password: 'secret123' }).success).toBe(false);
  });
});

describe('course validation', () => {
  it('accepts a minimal course and one with every optional field', () => {
    expect(createCourseValidationSchema.safeParse({ code: 'CS101', title: 'Intro to CS' }).success).toBe(true);
    expect(
      createCourseValidationSchema.safeParse({
        code: 'CS101',
        title: 'Intro to CS',
        description: 'Algorithms and data structures',
        instructor: 'Dr. Hoda Selim',
        location: 'Hall B2',
        color: '#4D96FF',
        credits: 3,
      }).success
    ).toBe(true);
  });

  it('rejects a short code and out-of-range credits', () => {
    expect(createCourseValidationSchema.safeParse({ code: 'C', title: 'Intro to CS' }).success).toBe(false);
    expect(createCourseValidationSchema.safeParse({ code: 'CS101', title: 'Intro to CS', credits: 13 }).success).toBe(false);
    expect(createCourseValidationSchema.safeParse({ code: 'CS101', title: 'Intro to CS', credits: 2.5 }).success).toBe(false);
  });

  it('lets a partial update carry a single field', () => {
    expect(updateCourseValidationSchema.safeParse({ title: 'Advanced CS' }).success).toBe(true);
    expect(updateCourseValidationSchema.safeParse({}).success).toBe(true);
  });
});

describe('exam and assignment validation', () => {
  it('accepts an exam with a parseable date', () => {
    const result = createExamValidationSchema.safeParse({
      courseId: 'course-1',
      title: 'Midterm',
      examDate: '2026-12-20T09:00:00.000Z',
      durationMinutes: 120,
    });
    expect(result.success).toBe(true);
  });

  it('rejects an unparseable exam date and an impossible duration', () => {
    expect(createExamValidationSchema.safeParse({ courseId: 'c1', title: 'Midterm', examDate: 'soon' }).success).toBe(false);
    expect(createExamValidationSchema.safeParse({ courseId: 'c1', title: 'Midterm', examDate: '2026-12-20', durationMinutes: 4 }).success).toBe(false);
  });

  it('accepts the three assignment priorities and rejects others', () => {
    const base = { courseId: 'c1', title: 'Lab report', dueDate: '2026-12-15' };
    for (const priority of ['low', 'medium', 'high'] as const) {
      expect(createAssignmentValidationSchema.safeParse({ ...base, priority }).success).toBe(true);
    }
    expect(createAssignmentValidationSchema.safeParse({ ...base, priority: 'urgent' }).success).toBe(false);
  });

  it('rejects an assignment without a course or a due date', () => {
    expect(createAssignmentValidationSchema.safeParse({ title: 'Lab report', dueDate: '2026-12-15' }).success).toBe(false);
    expect(createAssignmentValidationSchema.safeParse({ courseId: 'c1', title: 'Lab report', dueDate: 'later' }).success).toBe(false);
  });
});

describe('note, profile and schedule validation', () => {
  it('requires a title and content to create a note but not to update one', () => {
    expect(createNoteValidationSchema.safeParse({ title: 'Week 3', content: 'Recursion' }).success).toBe(true);
    expect(createNoteValidationSchema.safeParse({ title: '', content: 'Recursion' }).success).toBe(false);
    expect(updateNoteValidationSchema.safeParse({ content: 'Recursion and memoisation' }).success).toBe(true);
  });

  it('validates the avatar URL on a profile update', () => {
    expect(updateProfileValidationSchema.safeParse({ name: 'Nour', avatarUrl: 'https://example.edu/nour.png' }).success).toBe(true);
    expect(updateProfileValidationSchema.safeParse({ avatarUrl: 'not a url' }).success).toBe(false);
  });

  it('accepts a well-formed schedule event', () => {
    const result = createScheduleEventValidationSchema.safeParse({
      title: 'Algorithms lecture',
      dayOfWeek: 1,
      startTime: '09:00',
      endTime: '10:30',
    });
    expect(result.success).toBe(true);
  });

  it('refuses an event that ends before it starts', () => {
    const base = { title: 'Algorithms lecture', dayOfWeek: 1, startTime: '14:00', endTime: '09:00' };
    expect(createScheduleEventValidationSchema.safeParse(base).success).toBe(false);
    expect(createScheduleEventValidationSchema.safeParse({ ...base, endTime: '14:00' }).success).toBe(false);
    expect(createScheduleEventValidationSchema.safeParse({ ...base, endTime: '14:01' }).success).toBe(true);
  });

  it('rejects a bad weekday and a malformed time', () => {
    const base = { title: 'Algorithms lecture', dayOfWeek: 1, startTime: '09:00', endTime: '10:30' };
    expect(createScheduleEventValidationSchema.safeParse({ ...base, dayOfWeek: 7 }).success).toBe(false);
    expect(createScheduleEventValidationSchema.safeParse({ ...base, startTime: '9:00' }).success).toBe(false);
    expect(createScheduleEventValidationSchema.safeParse({ ...base, endTime: '24:00' }).success).toBe(false);
  });
});

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/prisma';

// Progress is stored, not derived on read, so every change to the lesson list
// or to one lesson's state has to leave the stored percentage telling the
// truth: an unfinished lesson must not keep a completion date, and a course
// whose lessons changed must move for the students already in it.

const body = (res: request.Response) => res.body.data ?? res.body;
const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

const register = async (name: string, email: string, role: string) => {
  const res = await request(app).post('/api/auth/register').send({ name, email, password: 'secret123', role });
  expect(res.status).toBe(201);
  return body(res).token as string;
};

let instructor = '';
let student = '';
let categoryId = '';

const makeCourse = async (title: string, lessons: string[]) => {
  const course = await request(app)
    .post('/api/courses')
    .set(auth(instructor))
    .send({ title, description: `Course ${title} for the progress suite`, categoryId });
  expect(course.status).toBe(201);
  const courseId = body(course).id as string;

  await request(app).patch(`/api/courses/${courseId}/publish`).set(auth(instructor)).send({ isPublished: true });

  const lessonIds: string[] = [];
  for (const lessonTitle of lessons) {
    const lesson = await request(app)
      .post(`/api/courses/${courseId}/lessons`)
      .set(auth(instructor))
      .send({ title: lessonTitle, content: `Content of ${lessonTitle}` });
    expect(lesson.status).toBe(201);
    lessonIds.push(body(lesson).id);
  }

  const enrolled = await request(app).post(`/api/courses/${courseId}/enroll`).set(auth(student));
  expect(enrolled.status).toBe(201);

  return { courseId, lessonIds };
};

const progressOf = async (courseId: string) => {
  const res = await request(app).get(`/api/courses/${courseId}/progress`).set(auth(student));
  expect(res.status).toBe(200);
  return body(res) as { percentComplete: number; isCompleted: boolean; completedLessonsCount: number };
};

beforeAll(async () => {
  instructor = await register('Progress Instructor', 'pg-instructor@example.com', 'INSTRUCTOR');
  student = await register('Progress Student', 'pg-student@example.com', 'STUDENT');

  const category = await request(app).post('/api/categories').set(auth(instructor)).send({ name: 'Progress Category' });
  expect(category.status).toBe(201);
  categoryId = body(category).id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('a lesson marked unfinished', () => {
  it('drops the moment it was completed instead of keeping it', async () => {
    const { courseId, lessonIds } = await makeCourse('Unfinish Course', ['One', 'Two']);

    await request(app).post(`/api/lessons/${lessonIds[0]}/progress`).set(auth(student)).send({ isCompleted: true });
    const done = await prisma.lessonProgress.findUnique({
      where: { studentId_lessonId: { studentId: (await me()).id, lessonId: lessonIds[0] } },
    });
    expect(done!.isCompleted).toBe(true);
    expect(done!.completedAt).not.toBeNull();

    await request(app).post(`/api/lessons/${lessonIds[0]}/progress`).set(auth(student)).send({ isCompleted: false });
    const undone = await prisma.lessonProgress.findUnique({
      where: { studentId_lessonId: { studentId: (await me()).id, lessonId: lessonIds[0] } },
    });
    expect(undone!.isCompleted).toBe(false);
    expect(undone!.completedAt).toBeNull();

    expect((await progressOf(courseId)).percentComplete).toBe(0);
  });
});

describe('the lesson list changing under an enrolled student', () => {
  it('moves the percentage down when a lesson is added to a finished course', async () => {
    const { courseId, lessonIds } = await makeCourse('Growing Course', ['One', 'Two']);
    for (const lessonId of lessonIds) {
      await request(app).post(`/api/lessons/${lessonId}/progress`).set(auth(student)).send({ isCompleted: true });
    }
    const finished = await progressOf(courseId);
    expect(finished.percentComplete).toBe(100);
    expect(finished.isCompleted).toBe(true);

    const added = await request(app)
      .post(`/api/courses/${courseId}/lessons`)
      .set(auth(instructor))
      .send({ title: 'Three', content: 'Content of Three' });
    expect(added.status).toBe(201);

    const after = await progressOf(courseId);
    expect(after.percentComplete).toBe(66.67);
    expect(after.isCompleted).toBe(false);
  });

  it('moves the percentage up when the lesson a student has not done is deleted', async () => {
    const { courseId, lessonIds } = await makeCourse('Shrinking Course', ['One', 'Two', 'Three']);
    await request(app).post(`/api/lessons/${lessonIds[0]}/progress`).set(auth(student)).send({ isCompleted: true });
    expect((await progressOf(courseId)).percentComplete).toBe(33.33);

    const removed = await request(app).delete(`/api/lessons/${lessonIds[2]}`).set(auth(instructor));
    expect(removed.status).toBe(200);

    const after = await progressOf(courseId);
    expect(after.percentComplete).toBe(50);
    expect(after.completedLessonsCount).toBe(1);
  });
});

let cachedMe: { id: string } | null = null;
const me = async () => {
  if (cachedMe) return cachedMe;
  const res = await request(app).get('/api/auth/me').set(auth(student));
  expect(res.status).toBe(200);
  cachedMe = { id: body(res).id };
  return cachedMe;
};

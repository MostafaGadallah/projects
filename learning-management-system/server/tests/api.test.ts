import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/prisma';

const body = (res: request.Response) => res.body.data ?? res.body;

let instructorToken = '';
let studentToken = '';
let adminToken = '';
let categoryId = '';
let courseId = '';
let quizId = '';
const questionIds: string[] = [];

afterAll(async () => {
  await prisma.$disconnect();
});

const register = (name: string, email: string, role: string) =>
  request(app).post('/api/auth/register').send({ name, email, password: 'secret123', role });

describe('health and authentication', () => {
  it('answers on /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('registers an instructor, a student and an admin', async () => {
    const instructor = await register('Hala Instructor', 'hala@example.com', 'INSTRUCTOR');
    expect(instructor.status).toBe(201);
    expect(body(instructor).user.role).toBe('INSTRUCTOR');
    instructorToken = body(instructor).token;

    const student = await register('Omar Student', 'omar@example.com', 'STUDENT');
    expect(student.status).toBe(201);
    expect(body(student).user.role).toBe('STUDENT');
    studentToken = body(student).token;

    const admin = await register('Nada Admin', 'nada@example.com', 'ADMIN');
    expect(admin.status).toBe(201);
    adminToken = body(admin).token;
  });

  it('logs in and rejects a wrong password', async () => {
    const ok = await request(app).post('/api/auth/login').send({ email: 'omar@example.com', password: 'secret123' });
    expect(ok.status).toBe(200);

    const bad = await request(app).post('/api/auth/login').send({ email: 'omar@example.com', password: 'wrong-one' });
    expect(bad.status).toBe(401);
  });

  it('returns the caller from /auth/me and refuses without a token', async () => {
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${studentToken}`);
    expect(me.status).toBe(200);
    expect(body(me).email).toBe('omar@example.com');

    expect((await request(app).get('/api/auth/me')).status).toBe(401);
  });
});

describe('courses', () => {
  it('keeps a student out of category creation', async () => {
    const res = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ name: 'Forbidden' });
    expect(res.status).toBe(403);
  });

  it('lets an instructor create a category', async () => {
    const res = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${instructorToken}`)
      .send({ name: 'Backend Engineering', description: 'Server side topics' });

    expect(res.status).toBe(201);
    categoryId = body(res).id;
    expect(categoryId).toEqual(expect.any(String));
  });

  it('creates a course inside that category', async () => {
    const res = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${instructorToken}`)
      .send({
        title: 'TypeScript for Backend Developers',
        description: 'Types, generics and runtime validation for server code.',
        categoryId,
      });

    expect(res.status).toBe(201);
    courseId = body(res).id;
    expect(body(res).title).toBe('TypeScript for Backend Developers');
    expect(body(res).isPublished).toBe(false);
  });

  it('refuses a publish request without the flag', async () => {
    const res = await request(app)
      .patch(`/api/courses/${courseId}/publish`)
      .set('Authorization', `Bearer ${instructorToken}`);
    expect(res.status).toBe(422);
  });

  it('publishes the course', async () => {
    const res = await request(app)
      .patch(`/api/courses/${courseId}/publish`)
      .set('Authorization', `Bearer ${instructorToken}`)
      .send({ isPublished: true });

    expect(res.status).toBe(200);
    expect(body(res).isPublished).toBe(true);
  });

  it('finds the course through the case-insensitive search', async () => {
    const res = await request(app).get('/api/courses?search=typescript');
    expect(res.status).toBe(200);
    const titles = body(res).map((c: { title: string }) => c.title);
    expect(titles).toContain('TypeScript for Backend Developers');
  });

  it('refuses a course with a malformed category id', async () => {
    const res = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${instructorToken}`)
      .send({ title: 'No category', description: 'This should be rejected by validation.', categoryId: 'nope' });
    // The validation middleware answers 422 for an invalid body.
    expect(res.status).toBe(422);
  });
});

describe('enrollment', () => {
  it('enrolls the student in the course', async () => {
    const res = await request(app)
      .post(`/api/courses/${courseId}/enroll`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect([200, 201]).toContain(res.status);
  });

  it('lists the enrollment for the student', async () => {
    const res = await request(app).get('/api/enrollments/me').set('Authorization', `Bearer ${studentToken}`);
    expect(res.status).toBe(200);
    const list = body(res);
    const ids = (Array.isArray(list) ? list : list.items ?? []).map((e: { courseId?: string; course?: { id: string } }) => e.courseId ?? e.course?.id);
    expect(ids).toContain(courseId);
  });
});

describe('quizzes', () => {
  it('creates a quiz with two questions', async () => {
    const res = await request(app)
      .post(`/api/courses/${courseId}/quizzes`)
      .set('Authorization', `Bearer ${instructorToken}`)
      .send({
        title: 'TypeScript basics',
        description: 'A short check',
        passingScore: 50,
        questions: [
          { questionText: 'Which keyword narrows a union?', options: ['typeof', 'as', 'in'], correctAnswer: 'typeof', points: 10 },
          { questionText: 'What does strict mode enable?', options: ['Stricter type checks', 'Faster runtime'], correctAnswer: 'Stricter type checks', points: 10 },
        ],
      });

    expect(res.status).toBe(201);
    quizId = body(res).id;
    const questions = body(res).questions;
    expect(questions).toHaveLength(2);
    // The options column is text in SQLite; the API must still return an array.
    expect(Array.isArray(questions[0].options)).toBe(true);
    expect(questions[0].options).toContain('typeof');
    questionIds.push(...questions.map((q: { id: string }) => q.id));
  });

  it('returns the quiz with its questions as arrays', async () => {
    const res = await request(app).get(`/api/quizzes/${quizId}`).set('Authorization', `Bearer ${instructorToken}`);
    expect(res.status).toBe(200);
    const quiz = body(res);
    expect(Array.isArray(quiz.questions)).toBe(true);
    expect(quiz.questions[0].options).toEqual(expect.arrayContaining(['typeof']));
  });

  it('grades a submitted attempt and stores the answers as an object', async () => {
    const res = await request(app)
      .post(`/api/quizzes/${quizId}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ answers: { [questionIds[0]]: 'typeof', [questionIds[1]]: 'Faster runtime' } });

    expect([200, 201]).toContain(res.status);
    const attempt = body(res);
    expect(attempt.score).toBe(10);
    expect(attempt.maxScore).toBe(20);
    // 10 of 20 is 50%, and the quiz passing score is 50.
    expect(attempt.percentage).toBe(50);
    expect(attempt.isPassed).toBe(true);
  });

  it('lists the student attempts with their answers', async () => {
    const res = await request(app)
      .get(`/api/quizzes/${quizId}/my-attempts`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    const attempts = body(res);
    expect(attempts.length).toBeGreaterThanOrEqual(1);
    expect(attempts[0].submittedAnswers[questionIds[0]]).toBe('typeof');
  });

  it('keeps a student from creating a quiz', async () => {
    const res = await request(app)
      .post(`/api/courses/${courseId}/quizzes`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ title: 'Nope' });
    expect(res.status).toBe(403);
  });
});

describe('admin', () => {
  it('serves the platform stats to an admin', async () => {
    const res = await request(app).get('/api/admin/stats').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  it('keeps a student out of the admin routes', async () => {
    const res = await request(app).get('/api/admin/stats').set('Authorization', `Bearer ${studentToken}`);
    expect(res.status).toBe(403);
  });

  it('answers 404 for an unknown route', async () => {
    const res = await request(app).get('/api/nowhere');
    expect(res.status).toBe(404);
  });
});

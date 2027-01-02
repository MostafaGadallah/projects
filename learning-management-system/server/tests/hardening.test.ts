import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/prisma';

const body = (res: request.Response) => res.body.data ?? res.body;

let adminToken = '';
let instructorToken = '';
let categoryId = '';
let courseId = '';

const register = (name: string, email: string, role: string) =>
  request(app).post('/api/auth/register').send({ name, email, password: 'secret123', role });

beforeAll(async () => {
  const admin = await register('Hardening Admin', 'hardening.admin@lms.local', 'ADMIN');
  expect(admin.status).toBe(201);
  adminToken = body(admin).token;

  const instructor = await register('Hardening Instructor', 'hardening.inst@lms.local', 'INSTRUCTOR');
  expect(instructor.status).toBe(201);
  instructorToken = body(instructor).token;

  const category = await request(app)
    .post('/api/categories')
    .set('Authorization', `Bearer ${instructorToken}`)
    .send({ name: 'Hardening Category', description: 'Category created by the hardening suite' });
  expect(category.status).toBe(201);
  categoryId = body(category).id;

  const course = await request(app)
    .post('/api/courses')
    .set('Authorization', `Bearer ${instructorToken}`)
    .send({
      title: 'Hardening Course',
      description: 'A course created by the hardening suite for testing.',
      categoryId,
      price: 0,
    });
  expect(course.status).toBe(201);
  courseId = body(course).id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('enrolling twice at once', () => {
  it('answers the second request with the same ALREADY_ENROLLED as a sequential one', async () => {
    const student = await register('Hardening Student', 'hardening.student@lms.local', 'STUDENT');
    expect(student.status).toBe(201);
    const studentToken = body(student).token;

    // A student can only enroll in a published course.
    const published = await request(app)
      .patch(`/api/courses/${courseId}/publish`)
      .set('Authorization', `Bearer ${instructorToken}`)
      .send({ isPublished: true });
    expect(published.status).toBe(200);

    const [first, second] = await Promise.all([
      request(app).post(`/api/courses/${courseId}/enroll`).set('Authorization', `Bearer ${studentToken}`),
      request(app).post(`/api/courses/${courseId}/enroll`).set('Authorization', `Bearer ${studentToken}`),
    ]);

    const statuses = [first.status, second.status].sort();
    expect(statuses).toEqual([201, 409]);

    const refused = [first, second].find((res) => res.status === 409)!;
    expect(refused.body.error.code).toBe('ALREADY_ENROLLED');

    const mine = await request(app).get('/api/enrollments/me').set('Authorization', `Bearer ${studentToken}`);
    const forThisCourse = body(mine).filter((row: { courseId: string }) => row.courseId === courseId);
    expect(forThisCourse).toHaveLength(1);
  });
});

describe('public course listing', () => {
  it('answers 422 for a non-numeric page instead of reaching Prisma with NaN', async () => {
    const res = await request(app).get('/api/courses?page=abc&limit=abc');
    expect(res.status).toBe(422);
  });

  it('answers 422 for a negative page', async () => {
    const res = await request(app).get('/api/courses?page=-2');
    expect(res.status).toBe(422);
  });

  it('still lists courses with a real page', async () => {
    const res = await request(app).get('/api/courses?page=1&limit=5');
    expect(res.status).toBe(200);
    expect(res.body.pagination.page).toBe(1);
    expect(res.body.pagination.limit).toBe(5);
  });
});

describe('deleting a course', () => {
  it('refuses while students are enrolled, and deletes once nobody is', async () => {
    const student = await register('Course Student', 'hardening.course.student@lms.local', 'STUDENT');
    expect(student.status).toBe(201);
    const studentToken = body(student).token;

    const course = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${instructorToken}`)
      .send({
        title: 'Course With Students',
        description: 'A course the delete rule is checked on.',
        categoryId,
        price: 0,
      });
    expect(course.status).toBe(201);
    const courseId = body(course).id as string;

    await request(app)
      .patch(`/api/courses/${courseId}/publish`)
      .set('Authorization', `Bearer ${instructorToken}`)
      .send({ isPublished: true });
    const enrolled = await request(app)
      .post(`/api/courses/${courseId}/enroll`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(enrolled.status).toBe(201);

    const refused = await request(app)
      .delete(`/api/courses/${courseId}`)
      .set('Authorization', `Bearer ${instructorToken}`);
    expect(refused.status).toBe(409);
    expect(refused.body.error.code).toBe('COURSE_HAS_ENROLLMENTS');

    // Still there, and still readable by the student.
    const still = await request(app).get(`/api/courses/${courseId}`).set('Authorization', `Bearer ${studentToken}`);
    expect(still.status).toBe(200);

    // An empty course of the same instructor can be deleted.
    const empty = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${instructorToken}`)
      .send({ title: 'Empty Course', description: 'Nobody is enrolled in this one.', categoryId, price: 0 });
    expect(empty.status).toBe(201);
    const removed = await request(app)
      .delete(`/api/courses/${body(empty).id}`)
      .set('Authorization', `Bearer ${instructorToken}`);
    expect(removed.status).toBe(200);
  });
});

describe('deleting course work that students have already answered', () => {
  it('refuses an assignment with submissions and a quiz with attempts', async () => {
    const student = await register('Work Student', 'hardening.work.student@lms.local', 'STUDENT');
    expect(student.status).toBe(201);
    const studentToken = body(student).token;

    const course = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${instructorToken}`)
      .send({ title: 'Course With Work', description: 'Assignments and a quiz live here.', categoryId, price: 0 });
    expect(course.status).toBe(201);
    const courseId = body(course).id as string;

    await request(app)
      .patch(`/api/courses/${courseId}/publish`)
      .set('Authorization', `Bearer ${instructorToken}`)
      .send({ isPublished: true });
    expect((await request(app).post(`/api/courses/${courseId}/enroll`).set('Authorization', `Bearer ${studentToken}`)).status).toBe(201);

    const assignment = await request(app)
      .post(`/api/courses/${courseId}/assignments`)
      .set('Authorization', `Bearer ${instructorToken}`)
      .send({ title: 'Essay', description: 'Write something.', dueDate: '2026-06-01T21:00:00.000Z', maxPoints: 10 });
    expect(assignment.status).toBe(201);
    const assignmentId = body(assignment).id as string;

    const submitted = await request(app)
      .post(`/api/assignments/${assignmentId}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ content: 'Here is my essay.' });
    expect(submitted.status).toBe(201);

    const refusedAssignment = await request(app)
      .delete(`/api/assignments/${assignmentId}`)
      .set('Authorization', `Bearer ${instructorToken}`);
    expect(refusedAssignment.status).toBe(409);
    expect(refusedAssignment.body.error.code).toBe('ASSIGNMENT_HAS_SUBMISSIONS');

    const quiz = await request(app)
      .post(`/api/courses/${courseId}/quizzes`)
      .set('Authorization', `Bearer ${instructorToken}`)
      .send({ title: 'Quick quiz', description: 'One question.', passingScore: 50 });
    expect(quiz.status).toBe(201);
    const quizId = body(quiz).id as string;

    const question = await request(app)
      .post(`/api/quizzes/${quizId}/questions`)
      .set('Authorization', `Bearer ${instructorToken}`)
      .send({ questionText: 'What is 2 + 2?', options: ['3', '4'], correctAnswer: '4', points: 5 });
    expect(question.status).toBe(201);
    const questionId = body(question).id as string;

    const attempt = await request(app)
      .post(`/api/quizzes/${quizId}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ answers: { [questionId]: '4' } });
    expect(attempt.status).toBe(201);

    const refusedQuiz = await request(app)
      .delete(`/api/quizzes/${quizId}`)
      .set('Authorization', `Bearer ${instructorToken}`);
    expect(refusedQuiz.status).toBe(409);
    expect(refusedQuiz.body.error.code).toBe('QUIZ_HAS_ATTEMPTS');
  });
});

describe('admin roles', () => {
  it('refuses to demote the only admin account', async () => {
    // Whatever the database started with, leave exactly one admin: every
    // demotion while another admin exists is allowed.
    const listed = await request(app)
      .get('/api/admin/users?role=ADMIN&limit=100')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listed.status).toBe(200);
    const adminIds = (body(listed) as { id: string }[]).map((user) => user.id);
    expect(adminIds.length).toBeGreaterThan(0);

    for (const id of adminIds.slice(1)) {
      const allowed = await request(app)
        .patch(`/api/admin/users/${id}/role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'INSTRUCTOR' });
      expect(allowed.status).toBe(200);
    }

    const onlyAdminId = adminIds[0];
    const refused = await request(app)
      .patch(`/api/admin/users/${onlyAdminId}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'STUDENT' });
    expect(refused.status).toBe(409);
    expect(refused.body.error.code).toBe('LAST_ADMIN');

    // Still an admin, so the admin routes are still reachable.
    const stats = await request(app).get('/api/admin/stats').set('Authorization', `Bearer ${adminToken}`);
    expect(stats.status).toBe(200);
  });

  it('demotes an admin once there is another one', async () => {
    const second = await register('Second Admin', 'hardening.admin2@lms.local', 'ADMIN');
    expect(second.status).toBe(201);
    const secondId = body(second).user.id as string;

    const changed = await request(app)
      .patch(`/api/admin/users/${secondId}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'INSTRUCTOR' });
    expect(changed.status).toBe(200);
    expect(changed.body.data.role).toBe('INSTRUCTOR');
  });
});

describe('admin user listing', () => {
  it('answers 422 for a non-numeric page instead of crashing', async () => {
    const res = await request(app)
      .get('/api/admin/users?page=abc&limit=abc')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(422);
  });

  it('answers 422 for an unknown role filter instead of an empty list', async () => {
    const res = await request(app)
      .get('/api/admin/users?role=BANANA')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(422);
  });

  it('still lists users with a real page and role', async () => {
    const res = await request(app)
      .get('/api/admin/users?page=1&limit=5&role=INSTRUCTOR')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.pagination.limit).toBe(5);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('caps an oversized page size at 100', async () => {
    const res = await request(app)
      .get('/api/admin/users?limit=9999')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.pagination.limit).toBe(100);
  });
});

describe('category deletion', () => {
  it('refuses to delete a category that still holds courses', async () => {
    const res = await request(app)
      .delete(`/api/categories/${categoryId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(409);
    expect(res.body.error.message).toContain('course');

    const still = await request(app).get(`/api/categories/${categoryId}`);
    expect(still.status).toBe(200);
  });

  it('deletes a category once it is empty', async () => {
    const empty = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${instructorToken}`)
      .send({ name: 'Hardening Empty Category', description: 'Nothing inside this one' });
    expect(empty.status).toBe(201);

    const res = await request(app)
      .delete(`/api/categories/${body(empty).id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  it('still serves the course it kept', async () => {
    // The course is a draft, so it is only visible to its instructor.
    const res = await request(app)
      .get(`/api/courses/${courseId}`)
      .set('Authorization', `Bearer ${instructorToken}`);
    expect(res.status).toBe(200);
    expect(body(res).id).toBe(courseId);
  });
});

describe('an instructor\'s course list', () => {
  let otherInstructorToken = '';
  let draftTitle = '';

  beforeAll(async () => {
    const other = await register('Second Instructor', 'second.inst@lms.local', 'INSTRUCTOR');
    expect(other.status).toBe(201);
    otherInstructorToken = body(other).token;

    draftTitle = 'Second Instructor Draft';
    const draft = await request(app)
      .post('/api/courses')
      .set('Authorization', `Bearer ${otherInstructorToken}`)
      .send({
        title: draftTitle,
        description: 'An unpublished course that belongs to the second instructor.',
        categoryId,
        price: 0,
      });
    expect(draft.status).toBe(201);
  });

  const titles = (res: request.Response) => (body(res).items ?? body(res)).map((c: { title: string }) => c.title);

  it('shows another instructor\'s draft to nobody but its owner and the admin', async () => {
    const mine = await request(app).get('/api/courses?limit=50').set('Authorization', `Bearer ${instructorToken}`);
    expect(mine.status).toBe(200);
    expect(titles(mine)).not.toContain(draftTitle);

    const theirs = await request(app)
      .get('/api/courses?limit=50')
      .set('Authorization', `Bearer ${otherInstructorToken}`);
    expect(theirs.status).toBe(200);
    expect(titles(theirs)).toContain(draftTitle);

    const admin = await request(app).get('/api/courses?limit=50').set('Authorization', `Bearer ${adminToken}`);
    expect(admin.status).toBe(200);
    expect(titles(admin)).toContain(draftTitle);
  });

  it('keeps the published catalogue in the same list', async () => {
    const res = await request(app).get('/api/courses?limit=50').set('Authorization', `Bearer ${otherInstructorToken}`);
    expect(titles(res)).toContain('Hardening Course');
  });
});

describe('course progress access', () => {
  let studentToken = '';

  beforeAll(async () => {
    const student = await register('Progress Student', 'progress.student@lms.local', 'STUDENT');
    expect(student.status).toBe(201);
    studentToken = body(student).token;
  });

  it('refuses progress for a student who never enrolled', async () => {
    const res = await request(app)
      .get(`/api/courses/${courseId}/progress`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('ENROLLMENT_REQUIRED');
  });

  it('still answers for the instructor who owns the course', async () => {
    const res = await request(app)
      .get(`/api/courses/${courseId}/progress`)
      .set('Authorization', `Bearer ${instructorToken}`);

    expect(res.status).toBe(200);
    expect(body(res).courseId).toBe(courseId);
  });
});

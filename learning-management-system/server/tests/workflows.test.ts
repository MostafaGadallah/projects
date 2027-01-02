import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/prisma';

// The product's own promises, walked end to end: duplicate enrollment refused,
// lessons ordered, progress that goes up and back down, a quiz whose answer key
// never leaves the server, and a grade the student can read.

const body = (res: request.Response) => res.body.data ?? res.body;
const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

const register = async (name: string, email: string, role: string) => {
  const res = await request(app).post('/api/auth/register').send({ name, email, password: 'secret123', role });
  expect(res.status).toBe(201);
  return body(res).token as string;
};

let instructor = '';
let otherInstructor = '';
let student = '';
let categoryId = '';
let courseId = '';
let otherCourseId = '';
let assignmentId = '';
let submissionId = '';
let lessonIds: string[] = [];
let questionId = '';
let quizId = '';

beforeAll(async () => {
  instructor = await register('Workflow Instructor', 'wf-instructor@example.com', 'INSTRUCTOR');
  otherInstructor = await register('Other Instructor', 'wf-other@example.com', 'INSTRUCTOR');
  student = await register('Workflow Student', 'wf-student@example.com', 'STUDENT');

  const category = await request(app)
    .post('/api/categories')
    .set(auth(instructor))
    .send({ name: 'Workflow Category' });
  expect(category.status).toBe(201);
  categoryId = body(category).id;

  const course = await request(app)
    .post('/api/courses')
    .set(auth(instructor))
    .send({ title: 'Workflow Course', description: 'A course the workflow tests walk through', categoryId: body(category).id });
  expect(course.status).toBe(201);
  courseId = body(course).id;

  const otherCourse = await request(app)
    .post('/api/courses')
    .set(auth(otherInstructor))
    .send({ title: 'Other Course', description: 'A course the student never enrolls in', categoryId: body(category).id });
  expect(otherCourse.status).toBe(201);
  otherCourseId = body(otherCourse).id;

  for (const id of [courseId, otherCourseId]) {
    const published = await request(app).patch(`/api/courses/${id}/publish`).set(auth(id === courseId ? instructor : otherInstructor)).send({ isPublished: true });
    expect(published.status).toBe(200);
  }

  for (const title of ['First lesson', 'Second lesson']) {
    const lesson = await request(app)
      .post(`/api/courses/${courseId}/lessons`)
      .set(auth(instructor))
      .send({ title, content: `Content of ${title}` });
    expect(lesson.status).toBe(201);
    lessonIds.push(body(lesson).id);
  }

  const assignment = await request(app)
    .post(`/api/courses/${courseId}/assignments`)
    .set(auth(instructor))
    .send({ title: 'Workflow assignment', description: 'Hand in the workflow answer', maxPoints: 20 });
  expect(assignment.status).toBe(201);
  assignmentId = body(assignment).id;

  const quiz = await request(app)
    .post(`/api/courses/${courseId}/quizzes`)
    .set(auth(instructor))
    .send({ title: 'Workflow quiz', passingScore: 60 });
  expect(quiz.status).toBe(201);
  quizId = body(quiz).id;

  const question = await request(app)
    .post(`/api/quizzes/${quizId}/questions`)
    .set(auth(instructor))
    .send({ questionText: 'Which one is right?', options: ['Right', 'Wrong'], correctAnswer: 'Right', points: 2 });
  expect(question.status).toBe(201);
  questionId = body(question).id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('enrollment', () => {
  it('enrolls once and refuses the second time', async () => {
    const first = await request(app).post(`/api/courses/${courseId}/enroll`).set(auth(student));
    expect(first.status).toBe(201);

    const second = await request(app).post(`/api/courses/${courseId}/enroll`).set(auth(student));
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('ALREADY_ENROLLED');
  });

  it('refuses an unpublished course', async () => {
    const draft = await request(app)
      .post('/api/courses')
      .set(auth(instructor))
      .send({ title: 'Draft Course', description: 'Never published, so nobody may join', categoryId });
    expect(draft.status).toBe(201);

    const refused = await request(app).post(`/api/courses/${body(draft).id}/enroll`).set(auth(student));
    expect(refused.status).toBe(403);
    expect(refused.body.error.code).toBe('COURSE_NOT_PUBLISHED');
  });

  it('lists the enrollment for the student', async () => {
    const mine = await request(app).get('/api/enrollments/me').set(auth(student));
    expect(mine.status).toBe(200);
    expect((body(mine) as { courseId: string }[]).some((e) => e.courseId === courseId)).toBe(true);
  });
});

describe('lessons', () => {
  it('numbers new lessons in the order they were added', async () => {
    const list = await request(app).get(`/api/courses/${courseId}/lessons`).set(auth(student));
    expect(list.status).toBe(200);
    const lessons = body(list) as { id: string; order: number }[];
    expect(lessons.map((l) => l.id)).toEqual(lessonIds);
    expect(lessons.map((l) => l.order)).toEqual([1, 2]);
  });
});

describe('progress', () => {
  it('moves from zero to half to complete and back down', async () => {
    const start = await request(app).get(`/api/courses/${courseId}/progress`).set(auth(student));
    expect(body(start).percentComplete).toBe(0);

    const half = await request(app).post(`/api/lessons/${lessonIds[0]}/progress`).set(auth(student)).send({ isCompleted: true });
    expect(half.status).toBe(200);
    expect(body(half).courseProgress.percentComplete).toBe(50);

    const done = await request(app).post(`/api/lessons/${lessonIds[1]}/progress`).set(auth(student)).send({ isCompleted: true });
    expect(body(done).courseProgress.percentComplete).toBe(100);
    expect(body(done).courseProgress.isCompleted).toBe(true);

    const back = await request(app).post(`/api/lessons/${lessonIds[1]}/progress`).set(auth(student)).send({ isCompleted: false });
    expect(body(back).courseProgress.percentComplete).toBe(50);
    expect(body(back).courseProgress.isCompleted).toBe(false);
  });

  it('refuses a request without the boolean instead of completing the lesson', async () => {
    const before = await request(app).get(`/api/courses/${courseId}/progress`).set(auth(student));

    const missing = await request(app).post(`/api/lessons/${lessonIds[1]}/progress`).set(auth(student)).send({});
    expect(missing.status).toBe(422);

    const asString = await request(app).post(`/api/lessons/${lessonIds[1]}/progress`).set(auth(student)).send({ isCompleted: 'yes' });
    expect(asString.status).toBe(422);

    const after = await request(app).get(`/api/courses/${courseId}/progress`).set(auth(student));
    expect(body(after).percentComplete).toBe(body(before).percentComplete);
  });
});

describe('quizzes', () => {
  it('never sends the answer key to a student', async () => {
    const view = await request(app).get(`/api/quizzes/${quizId}`).set(auth(student));
    expect(view.status).toBe(200);
    const quiz = body(view);
    expect(quiz.questions).toHaveLength(1);
    expect(quiz.questions[0]).not.toHaveProperty('correctAnswer');
    expect(quiz.questions[0].options).toEqual(['Right', 'Wrong']);

    const asInstructor = await request(app).get(`/api/quizzes/${quizId}`).set(auth(instructor));
    expect(body(asInstructor).questions[0].correctAnswer).toBe('Right');
  });

  it('scores a right answer, a wrong answer and an unanswered question', async () => {
    const right = await request(app).post(`/api/quizzes/${quizId}/submit`).set(auth(student)).send({ answers: { [questionId]: 'Right' } });
    expect(right.status).toBe(201);
    expect(body(right)).toMatchObject({ score: 2, maxScore: 2, percentage: 100, isPassed: true });

    const wrong = await request(app).post(`/api/quizzes/${quizId}/submit`).set(auth(student)).send({ answers: { [questionId]: 'Wrong' } });
    expect(body(wrong)).toMatchObject({ score: 0, percentage: 0, isPassed: false });

    const blank = await request(app).post(`/api/quizzes/${quizId}/submit`).set(auth(student)).send({ answers: {} });
    expect(body(blank)).toMatchObject({ score: 0, maxScore: 2, isPassed: false });
  });
});

describe('a role that changed', () => {
  it('takes effect on the next request, not on the next token', async () => {
    const admin = await register('Workflow Admin', 'wf-admin@example.com', 'ADMIN');
    const me = await request(app).get('/api/auth/me').set(auth(instructor));
    expect(me.status).toBe(200);
    const instructorId = body(me).id as string;

    const demoted = await request(app)
      .patch(`/api/admin/users/${instructorId}/role`)
      .set(auth(admin))
      .send({ role: 'STUDENT' });
    expect(demoted.status).toBe(200);

    // The token was signed when this account was an instructor. Its role is
    // read from the account now, so the demotion lands immediately.
    const attempt = await request(app)
      .post('/api/courses')
      .set(auth(instructor))
      .send({
        title: 'A course after the demotion',
        description: 'This must not be allowed with a stale token',
        categoryId,
      });
    expect(attempt.status).toBe(403);

    const restored = await request(app)
      .patch(`/api/admin/users/${instructorId}/role`)
      .set(auth(admin))
      .send({ role: 'INSTRUCTOR' });
    expect(restored.status).toBe(200);
  });
});

describe('a partial update', () => {
  it('keeps a published course published when only its title changes', async () => {
    const before = await request(app).get(`/api/courses/${courseId}`).set(auth(instructor));
    expect(body(before).isPublished).toBe(true);

    const edited = await request(app)
      .put(`/api/courses/${courseId}`)
      .set(auth(instructor))
      .send({ title: 'Workflow course, renamed' });

    expect(edited.status).toBe(200);
    expect(body(edited).title).toBe('Workflow course, renamed');
    expect(body(edited).isPublished).toBe(true);
  });

  it('keeps an assignment at its own max points when only its title changes', async () => {
    const edited = await request(app)
      .put(`/api/assignments/${assignmentId}`)
      .set(auth(instructor))
      .send({ title: 'Workflow assignment, renamed' });

    expect(edited.status).toBe(200);
    expect(body(edited).title).toBe('Workflow assignment, renamed');
    expect(body(edited).maxPoints).toBe(20);
  });
});

describe('assignments and grading', () => {
  it('takes a submission from the enrolled student', async () => {
    const submitted = await request(app).post(`/api/assignments/${assignmentId}/submit`).set(auth(student)).send({ content: 'my answer' });
    expect(submitted.status).toBe(201);

    const mine = await request(app).get(`/api/assignments/${assignmentId}/my-submission`).set(auth(student));
    expect(mine.status).toBe(200);
    expect(body(mine).content).toBe('my answer');
    expect(body(mine).score).toBeNull();
    submissionId = body(mine).id;
  });

  it('refuses a student who is not enrolled in that course', async () => {
    const outsider = await register('Outsider Student', 'wf-outsider@example.com', 'STUDENT');
    const assignment = await request(app)
      .post(`/api/courses/${otherCourseId}/assignments`)
      .set(auth(otherInstructor))
      .send({ title: 'Other assignment', description: 'Not for the workflow student', maxPoints: 10 });
    expect(assignment.status).toBe(201);

    const refused = await request(app).post(`/api/assignments/${body(assignment).id}/submit`).set(auth(outsider)).send({ content: 'let me in' });
    expect(refused.status).toBe(403);
    expect(refused.body.error.code).toBe('ENROLLMENT_REQUIRED');
  });

  it('answers 422 for a score above the maximum and 403 for a stranger', async () => {
    const tooHigh = await request(app).patch(`/api/submissions/${submissionId}/grade`).set(auth(instructor)).send({ score: 21 });
    expect(tooHigh.status).toBe(422);
    expect(tooHigh.body.error.code).toBe('INVALID_SCORE');

    const stranger = await request(app).patch(`/api/submissions/${submissionId}/grade`).set(auth(otherInstructor)).send({ score: 10 });
    expect(stranger.status).toBe(403);

    const studentGrading = await request(app).patch(`/api/submissions/${submissionId}/grade`).set(auth(student)).send({ score: 10 });
    expect(studentGrading.status).toBe(403);
  });

  it('hands the score and the feedback back to the student', async () => {
    const graded = await request(app).patch(`/api/submissions/${submissionId}/grade`).set(auth(instructor)).send({ score: 18, feedback: 'Good work' });
    expect(graded.status).toBe(200);

    const mine = await request(app).get(`/api/assignments/${assignmentId}/my-submission`).set(auth(student));
    expect(body(mine).score).toBe(18);
    expect(body(mine).feedback).toBe('Good work');
  });

  it('refuses a resubmission that would leave a stale grade on it', async () => {
    // The submission was graded 18 above. Handing it in again used to keep the
    // score and the feedback while the status went back to SUBMITTED, so the
    // student read a grade for work the instructor had never seen.
    const again = await request(app)
      .post(`/api/assignments/${assignmentId}/submit`)
      .set(auth(student))
      .send({ content: 'a second attempt' });

    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe('SUBMISSION_ALREADY_GRADED');
  });

});

// A quiz belongs to the course whose lessons it hangs off. Nothing checked the
// lesson, so a quiz could be pinned to another instructor's lesson, or to an id
// that does not exist at all and came back as a 500 from the database.
describe('quiz placement', () => {
  it('refuses a quiz pinned to a lesson in another course', async () => {
    const res = await request(app)
      .post(`/api/courses/${otherCourseId}/quizzes`)
      .set(auth(otherInstructor))
      .send({ title: 'Borrowed lesson quiz', lessonId: lessonIds[0] });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('LESSON_NOT_IN_COURSE');
  });

  it('answers 422, not a database error, for a lesson that does not exist', async () => {
    const res = await request(app)
      .post(`/api/courses/${courseId}/quizzes`)
      .set(auth(instructor))
      .send({ title: 'Ghost lesson quiz', lessonId: '00000000-0000-4000-8000-000000000000' });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('LESSON_NOT_IN_COURSE');
  });

  it('refuses to move a quiz onto another course lesson', async () => {
    const res = await request(app)
      .put(`/api/quizzes/${quizId}`)
      .set(auth(instructor))
      .send({ lessonId: '00000000-0000-4000-8000-000000000000' });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('LESSON_NOT_IN_COURSE');
  });

  it('updates the title of a quiz without touching anything else', async () => {
    const res = await request(app)
      .put(`/api/quizzes/${quizId}`)
      .set(auth(instructor))
      .send({ title: 'Workflow quiz, renamed' });
    expect(res.status).toBe(200);
    expect(body(res).title).toBe('Workflow quiz, renamed');
  });

  it('accepts a lesson of its own course', async () => {
    const res = await request(app)
      .put(`/api/quizzes/${quizId}`)
      .set(auth(instructor))
      .send({ lessonId: lessonIds[0] });
    expect(res.status).toBe(200);
    expect(body(res).lessonId).toBe(lessonIds[0]);
  });
});

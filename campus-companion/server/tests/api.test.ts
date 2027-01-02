import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/prisma';

let teacherToken = '';
let studentToken = '';
let outsiderToken = '';
let studentId = '';
let outsiderId = '';
let courseId = '';
let courseAssignmentId = '';
let personalAssignmentId = '';
let examId = '';
let noteId = '';
let classEventId = '';
let personalEventId = '';

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

async function register(name: string, email: string) {
  const res = await request(app).post('/api/auth/register').send({ name, email, password: 'secret123' });
  expect(res.status).toBe(201);
  return { token: res.body.data.token as string, id: res.body.data.user.id as string };
}

afterAll(async () => {
  await prisma.$disconnect();
});

describe('health', () => {
  it('answers on /api/health without a token', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Campus Companion API is running');
  });

  it('404s an unknown route', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

describe('authentication', () => {
  it('registers three accounts and returns a token each time', async () => {
    const teacher = await register('Dr. Salma Fouad', 'salma@example.edu');
    const student = await register('Omar Adel', 'omar@example.edu');
    const outsider = await register('Nada Samir', 'nada@example.edu');

    teacherToken = teacher.token;
    studentToken = student.token;
    outsiderToken = outsider.token;
    studentId = student.id;
    outsiderId = outsider.id;

    expect(teacherToken).toEqual(expect.any(String));
  });

  it('treats one address in any case as one account', async () => {
    const first = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Case Person', email: 'Case.Person@Example.edu', password: 'secret123' });
    expect(first.status).toBe(201);

    const duplicate = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Case Person', email: 'case.person@example.EDU', password: 'secret123' });
    expect(duplicate.status).toBe(409);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'CASE.PERSON@example.edu', password: 'secret123' });
    expect(login.status).toBe(200);
  });

  it('refuses a duplicate email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Copy Cat', email: 'omar@example.edu', password: 'secret123' });
    expect(res.status).toBe(409);
  });

  it('rejects a short password with field errors', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Short Pass', email: 'short@example.edu', password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.errors).toHaveProperty('password');
  });

  it('logs in, refuses a wrong password, and returns the current user', async () => {
    const ok = await request(app).post('/api/auth/login').send({ email: 'omar@example.edu', password: 'secret123' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.token).toEqual(expect.any(String));

    const bad = await request(app).post('/api/auth/login').send({ email: 'omar@example.edu', password: 'wrongpass' });
    expect(bad.status).toBe(401);

    const me = await request(app).get('/api/auth/me').set(auth(studentToken));
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe('omar@example.edu');
    expect(me.body.data.user).not.toHaveProperty('passwordHash');
  });

  it('refuses a missing or malformed token', async () => {
    expect((await request(app).get('/api/courses')).status).toBe(401);
    expect((await request(app).get('/api/courses').set({ Authorization: 'Token abc' })).status).toBe(401);
    expect((await request(app).get('/api/courses').set(auth('not-a-jwt'))).status).toBe(401);
  });
});

describe('courses and enrolment', () => {
  it('creates a course and makes the creator its instructor', async () => {
    const res = await request(app)
      .post('/api/courses')
      .set(auth(teacherToken))
      .send({ code: 'CS301', title: 'Operating Systems', instructor: 'Dr. Salma Fouad', credits: 3 });

    expect(res.status).toBe(201);
    courseId = res.body.data.course.id;

    const list = await request(app).get('/api/courses').set(auth(teacherToken));
    expect(list.status).toBe(200);
    expect(list.body.data.courses).toHaveLength(1);
    expect(list.body.data.courses[0].role).toBe('instructor');
  });

  it('refuses a duplicate course code', async () => {
    const res = await request(app).post('/api/courses').set(auth(teacherToken)).send({ code: 'CS301', title: 'Again' });
    expect(res.status).toBe(409);
  });

  it('hides a course from someone who is not enrolled', async () => {
    expect((await request(app).get('/api/courses').set(auth(studentToken))).body.data.courses).toHaveLength(0);
    expect((await request(app).get(`/api/courses/${courseId}`).set(auth(studentToken))).status).toBe(404);
  });

  it('lets a student enrol once, then read the course', async () => {
    const enroll = await request(app).post(`/api/courses/${courseId}/enroll`).set(auth(studentToken));
    expect(enroll.status).toBe(200);
    expect(enroll.body.data.enrollment.role).toBe('student');

    const again = await request(app).post(`/api/courses/${courseId}/enroll`).set(auth(studentToken));
    expect(again.status).toBe(409);

    const course = await request(app).get(`/api/courses/${courseId}`).set(auth(studentToken));
    expect(course.status).toBe(200);
    expect(course.body.data.course.code).toBe('CS301');
  });

  it('refuses a student editing or deleting the course', async () => {
    expect(
      (await request(app).patch(`/api/courses/${courseId}`).set(auth(studentToken)).send({ title: 'Hijacked' })).status
    ).toBe(403);
    expect((await request(app).delete(`/api/courses/${courseId}`).set(auth(studentToken))).status).toBe(403);
  });

  it('lets the instructor edit the course', async () => {
    const res = await request(app)
      .patch(`/api/courses/${courseId}`)
      .set(auth(teacherToken))
      .send({ location: 'Hall B' });
    expect(res.status).toBe(200);
    expect(res.body.data.course.location).toBe('Hall B');
  });
});

describe('assignments', () => {
  it('lets the instructor set course work and the student read it', async () => {
    const created = await request(app)
      .post('/api/assignments')
      .set(auth(teacherToken))
      .send({ courseId, title: 'Scheduler lab', dueDate: '2026-01-15T21:00:00.000Z', priority: 'high' });

    expect(created.status).toBe(201);
    expect(created.body.data.assignment.userId).toBeNull();
    courseAssignmentId = created.body.data.assignment.id;

    const list = await request(app).get('/api/assignments').set(auth(studentToken));
    expect(list.status).toBe(200);
    expect(list.body.data.assignments.map((a: any) => a.id)).toContain(courseAssignmentId);

    const byId = await request(app).get(`/api/assignments/${courseAssignmentId}`).set(auth(studentToken));
    expect(byId.status).toBe(200);
  });

  it('keeps a student own assignment private', async () => {
    const created = await request(app)
      .post('/api/assignments')
      .set(auth(studentToken))
      .send({ courseId, title: 'My own revision plan', dueDate: '2026-01-10T18:00:00.000Z' });

    expect(created.status).toBe(201);
    expect(created.body.data.assignment.userId).toBe(studentId);
    personalAssignmentId = created.body.data.assignment.id;

    const teacherList = await request(app).get('/api/assignments').set(auth(teacherToken));
    expect(teacherList.body.data.assignments.map((a: any) => a.id)).not.toContain(personalAssignmentId);

    const outsiderRead = await request(app).get(`/api/assignments/${personalAssignmentId}`).set(auth(outsiderToken));
    expect(outsiderRead.status).toBe(404);
  });

  it('keeps the instructor out of a student own assignment', async () => {
    const edit = await request(app)
      .patch(`/api/assignments/${personalAssignmentId}`)
      .set(auth(teacherToken))
      .send({ title: 'Changed by the instructor' });
    expect(edit.status).toBe(404);

    const remove = await request(app)
      .delete(`/api/assignments/${personalAssignmentId}`)
      .set(auth(teacherToken));
    expect(remove.status).toBe(404);

    const still = await request(app)
      .get(`/api/assignments/${personalAssignmentId}`)
      .set(auth(studentToken));
    expect(still.status).toBe(200);
    expect(still.body.data.assignment.title).toBe('My own revision plan');
  });

  it('refuses a student changing course work but allows their own', async () => {
    const blocked = await request(app)
      .patch(`/api/assignments/${courseAssignmentId}`)
      .set(auth(studentToken))
      .send({ isCompleted: true });
    expect(blocked.status).toBe(403);

    const own = await request(app)
      .patch(`/api/assignments/${personalAssignmentId}`)
      .set(auth(studentToken))
      .send({ isCompleted: true });
    expect(own.status).toBe(200);
    expect(own.body.data.assignment.isCompleted).toBe(true);

    const instructorEdit = await request(app)
      .patch(`/api/assignments/${courseAssignmentId}`)
      .set(auth(teacherToken))
      .send({ title: 'Scheduler lab (revised)' });
    expect(instructorEdit.status).toBe(200);
  });

  it('refuses an assignment on a course the caller is not in', async () => {
    const res = await request(app)
      .post('/api/assignments')
      .set(auth(outsiderToken))
      .send({ courseId, title: 'Not mine', dueDate: '2026-01-15T21:00:00.000Z' });
    expect(res.status).toBe(404);
  });

  it('filters by course and deletes', async () => {
    const filtered = await request(app).get(`/api/assignments?courseId=${courseId}`).set(auth(studentToken));
    expect(filtered.body.data.assignments).toHaveLength(2);

    const deleted = await request(app).delete(`/api/assignments/${personalAssignmentId}`).set(auth(studentToken));
    expect(deleted.status).toBe(200);

    const gone = await request(app).get(`/api/assignments/${personalAssignmentId}`).set(auth(studentToken));
    expect(gone.status).toBe(404);
  });
});

describe('exams', () => {
  it('lets only the instructor create one', async () => {
    const blocked = await request(app)
      .post('/api/exams')
      .set(auth(studentToken))
      .send({ courseId, title: 'Midterm', examDate: '2026-02-01T09:00:00.000Z' });
    expect(blocked.status).toBe(403);

    const created = await request(app)
      .post('/api/exams')
      .set(auth(teacherToken))
      .send({ courseId, title: 'Midterm', examDate: '2026-02-01T09:00:00.000Z', durationMinutes: 90 });
    expect(created.status).toBe(201);
    examId = created.body.data.exam.id;
  });

  it('shows the exam to enrolled students only', async () => {
    const list = await request(app).get('/api/exams').set(auth(studentToken));
    expect(list.body.data.exams.map((e: any) => e.id)).toContain(examId);

    const outsider = await request(app).get(`/api/exams/${examId}`).set(auth(outsiderToken));
    expect(outsider.status).toBe(404);
  });

  it('updates and deletes as the instructor', async () => {
    const updated = await request(app)
      .patch(`/api/exams/${examId}`)
      .set(auth(teacherToken))
      .send({ location: 'Hall B' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.exam.location).toBe('Hall B');

    const removed = await request(app).delete(`/api/exams/${examId}`).set(auth(teacherToken));
    expect(removed.status).toBe(200);
  });
});

describe('notes', () => {
  it('creates a note against a course the user is in', async () => {
    const res = await request(app)
      .post('/api/notes')
      .set(auth(studentToken))
      .send({ title: 'Scheduling', content: 'Round robin vs priority', courseId });
    expect(res.status).toBe(201);
    noteId = res.body.data.note.id;
    expect(res.body.data.note.course.code).toBe('CS301');
  });

  it('refuses a note filed against a course the user is not in', async () => {
    const res = await request(app)
      .post('/api/notes')
      .set(auth(outsiderToken))
      .send({ title: 'Peek', content: 'Not my course', courseId });
    expect(res.status).toBe(404);
  });

  it('files an empty course id as no course instead of failing on the database', async () => {
    const created = await request(app)
      .post('/api/notes')
      .set(auth(studentToken))
      .send({ title: 'Unfiled note', content: 'no course yet', courseId: '' });
    expect(created.status).toBe(201);
    expect(created.body.data.note.courseId).toBeNull();

    const cleared = await request(app)
      .patch(`/api/notes/${created.body.data.note.id}`)
      .set(auth(studentToken))
      .send({ courseId: '' });
    expect(cleared.status).toBe(200);
    expect(cleared.body.data.note.courseId).toBeNull();

    await request(app).delete(`/api/notes/${created.body.data.note.id}`).set(auth(studentToken));
  });

  it('keeps notes private and lets the owner edit them', async () => {
    const mine = await request(app).get(`/api/notes/${noteId}`).set(auth(studentToken));
    expect(mine.status).toBe(200);

    const theirs = await request(app).get(`/api/notes/${noteId}`).set(auth(outsiderToken));
    expect(theirs.status).toBe(404);

    const updated = await request(app)
      .patch(`/api/notes/${noteId}`)
      .set(auth(studentToken))
      .send({ content: 'Round robin, priority, and deadlines' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.note.content).toContain('deadlines');
  });
});

describe('schedule', () => {
  it('lets the instructor put a class on the timetable', async () => {
    const blocked = await request(app)
      .post('/api/schedule')
      .set(auth(studentToken))
      .send({ courseId, title: 'Lecture', dayOfWeek: 1, startTime: '09:00', endTime: '10:30' });
    expect(blocked.status).toBe(403);

    const created = await request(app)
      .post('/api/schedule')
      .set(auth(teacherToken))
      .send({ courseId, title: 'Lecture', dayOfWeek: 1, startTime: '09:00', endTime: '10:30', location: 'Hall B' });
    expect(created.status).toBe(201);
    classEventId = created.body.data.event.id;
  });

  it('shows the class to the student and honours the day filter', async () => {
    const monday = await request(app).get('/api/schedule?dayOfWeek=1').set(auth(studentToken));
    expect(monday.status).toBe(200);
    expect(monday.body.data.schedule.map((e: any) => e.id)).toContain(classEventId);

    const tuesday = await request(app).get('/api/schedule?dayOfWeek=2').set(auth(studentToken));
    expect(tuesday.body.data.schedule).toHaveLength(0);
  });

  it('keeps a personal event private to its owner', async () => {
    const created = await request(app)
      .post('/api/schedule')
      .set(auth(studentToken))
      .send({ title: 'Study group', dayOfWeek: 3, startTime: '17:00', endTime: '18:00' });
    expect(created.status).toBe(201);
    personalEventId = created.body.data.event.id;

    const teacherList = await request(app).get('/api/schedule').set(auth(teacherToken));
    expect(teacherList.body.data.schedule.map((e: any) => e.id)).not.toContain(personalEventId);

    const outsiderRead = await request(app).get(`/api/schedule/${personalEventId}`).set(auth(outsiderToken));
    expect(outsiderRead.status).toBe(404);
  });

  it('refuses a student changing the class and allows deleting their own event', async () => {
    const blocked = await request(app)
      .patch(`/api/schedule/${classEventId}`)
      .set(auth(studentToken))
      .send({ startTime: '11:00' });
    expect(blocked.status).toBe(403);

    const own = await request(app).delete(`/api/schedule/${personalEventId}`).set(auth(studentToken));
    expect(own.status).toBe(200);
  });

  it('makes an event moved onto a course visible to the whole class', async () => {
    const personal = await request(app)
      .post('/api/schedule')
      .set(auth(teacherToken))
      .send({ title: 'Draft lecture', dayOfWeek: 4, startTime: '08:00', endTime: '09:00' });
    expect(personal.status).toBe(201);
    const eventId = personal.body.data.event.id;

    const hidden = await request(app).get('/api/schedule?dayOfWeek=4').set(auth(studentToken));
    expect(hidden.body.data.schedule.map((e: any) => e.id)).not.toContain(eventId);

    const moved = await request(app)
      .patch(`/api/schedule/${eventId}`)
      .set(auth(teacherToken))
      .send({ courseId });
    expect(moved.status).toBe(200);
    expect(moved.body.data.event.courseId).toBe(courseId);

    const shown = await request(app).get('/api/schedule?dayOfWeek=4').set(auth(studentToken));
    expect(shown.body.data.schedule.map((e: any) => e.id)).toContain(eventId);

    await request(app).delete(`/api/schedule/${eventId}`).set(auth(teacherToken));
  });

  it('refuses a day filter that is not a day', async () => {
    // A word or an empty value used to reach the database as NaN and answer 500.
    for (const value of ['abc', '', '9', '-1', '1.5']) {
      const res = await request(app).get(`/api/schedule?dayOfWeek=${value}`).set(auth(studentToken));
      expect(res.status).toBe(400);
    }

    const monday = await request(app).get('/api/schedule?dayOfWeek=1').set(auth(studentToken));
    expect(monday.status).toBe(200);
  });

  it('refuses a class that ends before it starts', async () => {
    const backwards = await request(app)
      .post('/api/schedule')
      .set(auth(teacherToken))
      .send({ courseId, title: 'Backwards', dayOfWeek: 2, startTime: '14:00', endTime: '09:00' });
    expect(backwards.status).toBe(400);
    expect(backwards.body.errors.endTime[0]).toMatch(/after the start/i);

    const zeroLength = await request(app)
      .post('/api/schedule')
      .set(auth(teacherToken))
      .send({ courseId, title: 'Zero length', dayOfWeek: 2, startTime: '14:00', endTime: '14:00' });
    expect(zeroLength.status).toBe(400);
  });

  it('refuses a move that would leave the class ending before it starts', async () => {
    // The class runs 09:00 to 10:30.
    const tooLate = await request(app)
      .patch(`/api/schedule/${classEventId}`)
      .set(auth(teacherToken))
      .send({ startTime: '11:00' });
    expect(tooLate.status).toBe(400);

    const stillInside = await request(app)
      .patch(`/api/schedule/${classEventId}`)
      .set(auth(teacherToken))
      .send({ startTime: '09:30' });
    expect(stillInside.status).toBe(200);

    const endTooEarly = await request(app)
      .patch(`/api/schedule/${classEventId}`)
      .set(auth(teacherToken))
      .send({ endTime: '09:00' });
    expect(endTooEarly.status).toBe(400);
  });
});

describe('notifications', () => {
  let notificationId = '';

  it('lists only the caller notifications and counts the unread ones', async () => {
    const created = await prisma.notification.create({
      data: { userId: studentId, title: 'Midterm moved', body: 'Hall B at 09:00', type: 'exam' },
    });
    notificationId = created.id;
    await prisma.notification.create({
      data: { userId: outsiderId, title: 'Not yours', body: 'Should stay hidden' },
    });

    const res = await request(app).get('/api/notifications').set(auth(studentToken));
    expect(res.status).toBe(200);
    expect(res.body.data.notifications).toHaveLength(1);
    expect(res.body.data.unreadCount).toBe(1);
  });

  it('marks one read, then all read, then deletes', async () => {
    const one = await request(app).patch(`/api/notifications/${notificationId}/read`).set(auth(studentToken));
    expect(one.status).toBe(200);
    expect(one.body.data.notification.isRead).toBe(true);

    const all = await request(app).patch('/api/notifications/read-all').set(auth(studentToken));
    expect(all.status).toBe(200);
    expect(all.body.data.updated).toBe(0);

    const removed = await request(app).delete(`/api/notifications/${notificationId}`).set(auth(studentToken));
    expect(removed.status).toBe(200);
  });

  it('refuses someone else notification', async () => {
    const res = await request(app).patch(`/api/notifications/${notificationId}/read`).set(auth(outsiderToken));
    expect(res.status).toBe(404);
  });
});

describe('profile', () => {
  it('reads and updates the profile', async () => {
    const read = await request(app).get('/api/profile').set(auth(studentToken));
    expect(read.status).toBe(200);
    expect(read.body.data.profile.email).toBe('omar@example.edu');

    const updated = await request(app)
      .patch('/api/profile')
      .set(auth(studentToken))
      .send({ university: 'Cairo University', yearOfStudy: 3 });
    expect(updated.status).toBe(200);
    expect(updated.body.data.profile.university).toBe('Cairo University');
  });

  it('rejects an invalid avatar URL', async () => {
    const res = await request(app)
      .patch('/api/profile')
      .set(auth(studentToken))
      .send({ avatarUrl: 'not-a-url' });
    expect(res.status).toBe(400);
  });
});

describe('AI study helper', () => {
  it('answers with the caller academic context', async () => {
    const res = await request(app).post('/api/ai/chat').set(auth(studentToken)).send({ message: 'make me a study plan' });
    expect(res.status).toBe(200);
    expect(typeof res.body.data.message).toBe('string');
    expect(res.body.data.academicContext.enrolledCoursesCount).toBe(1);
  });

  it('counts only the exams that are still ahead', async () => {
    // The study plan is built on this number. Counting every exam ever recorded
    // told a student with last term's papers behind them that they had exams
    // coming up.
    const past = await request(app)
      .post('/api/exams')
      .set(auth(teacherToken))
      .send({ courseId, title: 'Last term paper', examDate: '2020-05-01T09:00:00.000Z', durationMinutes: 60 });
    expect(past.status).toBe(201);

    const ahead = await request(app)
      .post('/api/exams')
      .set(auth(teacherToken))
      .send({
        courseId,
        title: 'Next week paper',
        examDate: new Date(Date.now() + 7 * 86400000).toISOString(),
        durationMinutes: 60,
      });
    expect(ahead.status).toBe(201);

    const res = await request(app)
      .post('/api/ai/chat')
      .set(auth(studentToken))
      .send({ message: 'build me a study plan for my exams' });

    expect(res.status).toBe(200);
    expect(res.body.data.academicContext.upcomingExamsCount).toBe(1);
  });

  it('requires a message', async () => {
    const res = await request(app).post('/api/ai/chat').set(auth(studentToken)).send({ message: '' });
    expect(res.status).toBe(400);
  });
});

describe('deleting an account', () => {
  it('removes the user and their own data', async () => {
    const res = await request(app).delete('/api/profile').set(auth(outsiderToken));
    expect(res.status).toBe(200);

    const me = await request(app).get('/api/auth/me').set(auth(outsiderToken));
    expect(me.status).toBe(401);
  });

  it('stops the token that was signed for it', async () => {
    const notes = await request(app).get('/api/notes').set(auth(outsiderToken));
    expect(notes.status).toBe(401);

    const created = await request(app)
      .post('/api/notes')
      .set(auth(outsiderToken))
      .send({ title: 'Ghost note', content: 'written after the account was gone' });
    expect(created.status).toBe(401);
  });
});

describe('course deletion', () => {
  it('lets the instructor delete the course and then answers 404', async () => {
    const res = await request(app).delete(`/api/courses/${courseId}`).set(auth(teacherToken));
    expect(res.status).toBe(200);

    const gone = await request(app).get(`/api/courses/${courseId}`).set(auth(teacherToken));
    expect(gone.status).toBe(404);
  });

  it('deleted the course work with it', async () => {
    expect(await prisma.assignment.count()).toBe(0);
    expect(await prisma.note.count({ where: { courseId } })).toBe(0);
  });
});

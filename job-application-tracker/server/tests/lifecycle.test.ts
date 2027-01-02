import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { prisma } from '../src/config/prisma';

// What a tracker has to get right on its own: the date an application was
// actually sent, the history that explains how it moved, work that is finished
// or dismissed staying that way, and a deleted application taking its children
// with it instead of leaving them behind.

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

const registerUser = async (name: string, email: string): Promise<string> => {
  const res = await request(app).post('/api/auth/register').send({ name, email, password: 'secret123' });
  expect(res.status).toBe(201);
  return res.body.data.token;
};

let token = '';
let companyId = '';

const createApplication = async (positionTitle: string, status?: string) => {
  const res = await request(app)
    .post('/api/applications')
    .set(auth(token))
    .send({ companyId, positionTitle, ...(status ? { status } : {}) });
  expect(res.status).toBe(201);
  return res.body.data as { id: string; status: string; appliedAt: string | null };
};

const moveTo = async (applicationId: string, status: string) => {
  const res = await request(app)
    .patch(`/api/applications/${applicationId}/status`)
    .set(auth(token))
    .send({ status });
  expect(res.status).toBe(200);
  return res.body.data;
};

beforeAll(async () => {
  token = await registerUser('Tracker User', 'lifecycle-tracker@example.com');
  const company = await request(app).post('/api/companies').set(auth(token)).send({ name: 'Lifecycle Co' });
  expect(company.status).toBe(201);
  companyId = company.body.data.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('the date an application was sent', () => {
  it('is stamped when the application reaches APPLIED, and stays put afterwards', async () => {
    const application = await createApplication('Backend engineer');
    expect(application.appliedAt).toBeNull();

    const applied = await moveTo(application.id, 'APPLIED');
    expect(applied.appliedAt).not.toBeNull();
    const stampedAt = applied.appliedAt;

    await new Promise((resolve) => setTimeout(resolve, 20));
    const screening = await moveTo(application.id, 'SCREENING');
    expect(screening.appliedAt).toBe(stampedAt);
  });

  it('is already there for an application created past APPLIED', async () => {
    const application = await createApplication('Platform engineer', 'INTERVIEW');
    expect(application.status).toBe('INTERVIEW');
    expect(
      application.appliedAt,
      'an application at interview stage has been applied to, so it needs the date it was sent'
    ).not.toBeNull();
  });

  it('goes back to empty when the application returns to SAVED', async () => {
    const application = await createApplication('Sent by mistake');
    await moveTo(application.id, 'APPLIED');

    const back = await moveTo(application.id, 'SAVED');
    expect(back.appliedAt).toBeNull();
  });

  it('is not invented for an application that is only saved', async () => {
    const application = await createApplication('Saved for later', 'SAVED');
    expect(application.appliedAt).toBeNull();
  });
});

describe('the activity history', () => {
  it('records one entry per real status change with the stage it came from', async () => {
    const application = await createApplication('History walker');

    await moveTo(application.id, 'APPLIED');
    await moveTo(application.id, 'SCREENING');
    await moveTo(application.id, 'SCREENING');

    const res = await request(app)
      .get(`/api/activity?applicationId=${application.id}`)
      .set(auth(token));
    expect(res.status).toBe(200);

    const entries = (res.body.data as { action: string; metadata: any }[]).filter(
      (entry) => entry.action === 'STATUS_CHANGED'
    );
    expect(entries).toHaveLength(2);
    const screening = entries.find((entry) => entry.metadata?.toStatus === 'SCREENING');
    expect(screening?.metadata?.fromStatus).toBe('APPLIED');
  });
});

describe('a finished task', () => {
  it('keeps its completion date until it is reopened, and logs the completion once', async () => {
    const application = await createApplication('Task owner');
    const created = await request(app)
      .post('/api/tasks')
      .set(auth(token))
      .send({ title: 'Send the follow-up email', applicationId: application.id });
    expect(created.status).toBe(201);
    const taskId = created.body.data.id as string;

    const done = await request(app).patch(`/api/tasks/${taskId}/complete`).set(auth(token));
    expect(done.status).toBe(200);
    expect(done.body.data.completedAt).not.toBeNull();

    const completedAgain = await request(app).patch(`/api/tasks/${taskId}/complete`).set(auth(token));
    expect(completedAgain.body.data.completedAt).toBe(done.body.data.completedAt);

    const reopened = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set(auth(token))
      .send({ status: 'PENDING' });
    expect(reopened.status).toBe(200);
    expect(reopened.body.data.completedAt).toBeNull();

    const activity = await request(app).get(`/api/activity?applicationId=${application.id}`).set(auth(token));
    const completions = (activity.body.data as { action: string }[]).filter(
      (entry) => entry.action === 'TASK_COMPLETED'
    );
    expect(completions).toHaveLength(1);
  });

  it('keeps its status and its priority when only its title changes', async () => {
    const created = await request(app)
      .post('/api/tasks')
      .set(auth(token))
      .send({ title: 'Draft the thank-you note', priority: 'HIGH' });
    expect(created.status).toBe(201);
    const taskId = created.body.data.id as string;

    const done = await request(app).patch(`/api/tasks/${taskId}/complete`).set(auth(token));
    expect(done.status).toBe(200);

    const renamed = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set(auth(token))
      .send({ title: 'Draft the thank-you note to Rana' });

    expect(renamed.status).toBe(200);
    expect(renamed.body.data.title).toBe('Draft the thank-you note to Rana');
    expect(renamed.body.data.status).toBe('COMPLETED');
    expect(renamed.body.data.priority).toBe('HIGH');
    expect(renamed.body.data.completedAt).not.toBeNull();
  });
});

describe('a dismissed reminder', () => {
  it('stops counting as pending work without losing when it was due', async () => {
    const application = await createApplication('Reminder owner');
    const remindAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const created = await request(app)
      .post('/api/reminders')
      .set(auth(token))
      .send({ title: 'Chase the recruiter', remindAt, applicationId: application.id });
    expect(created.status).toBe(201);
    const reminderId = created.body.data.id as string;

    const before = await request(app).get('/api/analytics/summary').set(auth(token));
    const pendingBefore = before.body.data.workload.pendingReminders as number;

    const dismissed = await request(app).patch(`/api/reminders/${reminderId}/dismiss`).set(auth(token));
    expect(dismissed.status).toBe(200);
    expect(dismissed.body.data.status).toBe('DISMISSED');
    expect(new Date(dismissed.body.data.remindAt).toISOString()).toBe(remindAt);

    const after = await request(app).get('/api/analytics/summary').set(auth(token));
    expect(after.body.data.workload.pendingReminders).toBe(pendingBefore - 1);
  });

  it('stays dismissed when its title changes', async () => {
    const remindAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
    const created = await request(app)
      .post('/api/reminders')
      .set(auth(token))
      .send({ title: 'Ping the recruiter', remindAt });
    expect(created.status).toBe(201);
    const reminderId = created.body.data.id as string;

    const dismissed = await request(app).patch(`/api/reminders/${reminderId}/dismiss`).set(auth(token));
    expect(dismissed.status).toBe(200);

    const renamed = await request(app)
      .put(`/api/reminders/${reminderId}`)
      .set(auth(token))
      .send({ title: 'Ping the recruiter about the offer' });

    expect(renamed.status).toBe(200);
    expect(renamed.body.data.title).toBe('Ping the recruiter about the offer');
    expect(renamed.body.data.status).toBe('DISMISSED');
  });
});

describe('a cancelled interview', () => {
  it('stays cancelled and keeps its type when another field changes', async () => {
    const application = await createApplication('Interview owner');
    const created = await request(app)
      .post('/api/interviews')
      .set(auth(token))
      .send({
        applicationId: application.id,
        type: 'ONSITE',
        scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        status: 'CANCELLED',
      });
    expect(created.status).toBe(201);
    const interviewId = created.body.data.id as string;

    const moved = await request(app)
      .put(`/api/interviews/${interviewId}`)
      .set(auth(token))
      .send({ location: 'Their office, third floor' });

    expect(moved.status).toBe(200);
    expect(moved.body.data.location).toBe('Their office, third floor');
    expect(moved.body.data.status).toBe('CANCELLED');
    expect(moved.body.data.type).toBe('ONSITE');
  });
});

describe('deleting an application', () => {
  it('takes its interviews, tasks, notes and reminders with it', async () => {
    const application = await createApplication('Application with children');
    const applicationId = application.id;

    const interview = await request(app)
      .post('/api/interviews')
      .set(auth(token))
      .send({ applicationId, scheduledAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(), type: 'VIDEO' });
    expect(interview.status).toBe(201);

    const task = await request(app)
      .post('/api/tasks')
      .set(auth(token))
      .send({ title: 'Prepare for the interview', applicationId });
    expect(task.status).toBe(201);

    const note = await request(app)
      .post('/api/notes')
      .set(auth(token))
      .send({ content: 'They asked about the projects repo.', applicationId });
    expect(note.status).toBe(201);

    const reminder = await request(app)
      .post('/api/reminders')
      .set(auth(token))
      .send({ title: 'Thank-you note', remindAt: new Date(Date.now() + 3600_000).toISOString(), applicationId });
    expect(reminder.status).toBe(201);

    const removed = await request(app).delete(`/api/applications/${applicationId}`).set(auth(token));
    expect(removed.status).toBe(200);

    const interviews = await request(app).get('/api/interviews').set(auth(token));
    expect(interviews.status).toBe(200);
    expect(
      (interviews.body.data as { applicationId: string }[]).some((row) => row.applicationId === applicationId)
    ).toBe(false);

    const tasks = await request(app).get('/api/tasks').set(auth(token));
    expect((tasks.body.data as { applicationId?: string }[]).some((row) => row.applicationId === applicationId)).toBe(
      false
    );

    const notes = await request(app).get('/api/notes').set(auth(token));
    expect((notes.body.data as { applicationId?: string }[]).some((row) => row.applicationId === applicationId)).toBe(
      false
    );

    const reminders = await request(app).get('/api/reminders').set(auth(token));
    expect(
      (reminders.body.data as { applicationId?: string }[]).some((row) => row.applicationId === applicationId)
    ).toBe(false);
  });
});

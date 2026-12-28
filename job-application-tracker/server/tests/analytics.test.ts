import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { prisma } from '../src/config/prisma';

afterAll(async () => {
  await prisma.$disconnect();
});

const STATUSES = [
  'SAVED',
  'APPLIED',
  'SCREENING',
  'INTERVIEW',
  'TECHNICAL',
  'OFFER',
  'REJECTED',
  'WITHDRAWN',
];

async function registerUser(name: string, email: string): Promise<string> {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password: 'secret123' });
  expect(res.status).toBe(201);
  return res.body.data.token;
}

async function createCompany(token: string, name: string): Promise<string> {
  const res = await request(app)
    .post('/api/companies')
    .set('Authorization', `Bearer ${token}`)
    .send({ name });
  expect(res.status).toBe(201);
  return res.body.data.id;
}

async function createApplication(
  token: string,
  companyId: string,
  positionTitle: string,
  status?: string
): Promise<string> {
  const res = await request(app)
    .post('/api/applications')
    .set('Authorization', `Bearer ${token}`)
    .send({ companyId, positionTitle, status });
  expect(res.status).toBe(201);
  return res.body.data.id;
}

function summaryFor(token: string) {
  return request(app).get('/api/analytics/summary').set('Authorization', `Bearer ${token}`);
}

describe('analytics summary', () => {
  it('refuses the request without a token', async () => {
    const res = await request(app).get('/api/analytics/summary');
    expect(res.status).toBe(401);
  });

  it('reports zeros for an account with no data', async () => {
    const token = await registerUser('Analytics Empty', 'analytics-empty@example.com');

    const res = await summaryFor(token);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const { totals, byStatus, rates, workload } = res.body.data;
    expect(totals).toEqual({ applications: 0, companies: 0, activeApplications: 0 });
    expect(Object.keys(byStatus).sort()).toEqual([...STATUSES].sort());
    for (const status of STATUSES) {
      expect(byStatus[status]).toBe(0);
    }
    expect(rates).toEqual({ responseRate: 0, offerRate: 0 });
    expect(workload).toEqual({
      upcomingInterviews: 0,
      openTasks: 0,
      overdueTasks: 0,
      pendingReminders: 0,
    });
  });

  it('counts applications per stage and derives the rates', async () => {
    const token = await registerUser('Analytics Rates', 'analytics-rates@example.com');
    const companyId = await createCompany(token, 'Rate Co');

    await createApplication(token, companyId, 'Backend Engineer', 'APPLIED');
    await createApplication(token, companyId, 'Platform Engineer', 'SCREENING');
    await createApplication(token, companyId, 'Node Developer', 'OFFER');
    await createApplication(token, companyId, 'API Developer', 'REJECTED');

    const res = await summaryFor(token);
    expect(res.status).toBe(200);

    const { totals, byStatus, rates } = res.body.data;
    expect(byStatus.APPLIED).toBe(1);
    expect(byStatus.SCREENING).toBe(1);
    expect(byStatus.OFFER).toBe(1);
    expect(byStatus.REJECTED).toBe(1);
    expect(byStatus.SAVED).toBe(0);
    expect(totals.applications).toBe(4);
    expect(totals.companies).toBe(1);
    expect(totals.activeApplications).toBe(3);
    expect(rates.responseRate).toBe(50);
    expect(rates.offerRate).toBe(25);
  });

  it('never counts another account rows', async () => {
    const mine = await registerUser('Analytics Mine', 'analytics-mine@example.com');
    const theirs = await registerUser('Analytics Theirs', 'analytics-theirs@example.com');

    const myCompany = await createCompany(mine, 'Mine Co');
    await createApplication(mine, myCompany, 'Backend Engineer', 'APPLIED');

    const theirCompany = await createCompany(theirs, 'Theirs Co');
    await createApplication(theirs, theirCompany, 'Data Engineer', 'OFFER');
    await createApplication(theirs, theirCompany, 'QA Engineer', 'REJECTED');

    const res = await summaryFor(mine);
    expect(res.body.data.totals.applications).toBe(1);
    expect(res.body.data.totals.companies).toBe(1);
    expect(res.body.data.byStatus.OFFER).toBe(0);
    expect(res.body.data.byStatus.REJECTED).toBe(0);
  });

  it('does not call a task due today overdue', async () => {
    const token = await registerUser('Analytics Due Today', 'analytics-due-today@example.com');
    const companyId = await createCompany(token, 'Due Today Co');
    const applicationId = await createApplication(token, companyId, 'Backend Engineer', 'APPLIED');

    // A calendar day, the way a date input sends it.
    const today = new Date();
    const todayOnly = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())).toISOString();

    const dueToday = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ applicationId, title: 'Reply to the recruiter', dueDate: todayOnly });
    expect(dueToday.status).toBe(201);

    const res = await summaryFor(token);
    expect(res.status).toBe(200);
    expect(res.body.data.workload.openTasks).toBe(1);
    expect(res.body.data.workload.overdueTasks).toBe(0);
  });

  it('refuses a date it cannot read instead of failing on it later', async () => {
    const token = await registerUser('Analytics Bad Date', 'analytics-bad-date@example.com');
    const companyId = await createCompany(token, 'Bad Date Co');
    const applicationId = await createApplication(token, companyId, 'Backend Engineer', 'APPLIED');

    const task = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Send the portfolio', dueDate: 'next tuesday' });
    expect(task.status).toBe(400);

    const reminder = await request(app)
      .post('/api/reminders')
      .set('Authorization', `Bearer ${token}`)
      .send({ applicationId, title: 'Chase the recruiter', remindAt: 'soon' });
    expect(reminder.status).toBe(400);

    const interview = await request(app)
      .post('/api/interviews')
      .set('Authorization', `Bearer ${token}`)
      .send({ applicationId, scheduledAt: 'tomorrow morning' });
    expect(interview.status).toBe(400);

    const application = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({ companyId, positionTitle: 'Platform Engineer', appliedAt: 'last week' });
    expect(application.status).toBe(400);
  });

  it('counts the work still open: upcoming interviews, open and overdue tasks, pending reminders', async () => {
    const token = await registerUser('Analytics Workload', 'analytics-workload@example.com');
    const companyId = await createCompany(token, 'Workload Co');
    const applicationId = await createApplication(token, companyId, 'Backend Engineer', 'INTERVIEW');

    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const upcoming = await request(app)
      .post('/api/interviews')
      .set('Authorization', `Bearer ${token}`)
      .send({ applicationId, scheduledAt: tomorrow });
    expect(upcoming.status).toBe(201);

    const past = await request(app)
      .post('/api/interviews')
      .set('Authorization', `Bearer ${token}`)
      .send({ applicationId, scheduledAt: yesterday, status: 'COMPLETED' });
    expect(past.status).toBe(201);

    const overdueTask = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Send thank-you note', dueDate: yesterday });
    expect(overdueTask.status).toBe(201);

    const doneTask = await request(app)
      .post('/api/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Update CV', status: 'COMPLETED' });
    expect(doneTask.status).toBe(201);

    const reminder = await request(app)
      .post('/api/reminders')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Follow up with the recruiter', remindAt: tomorrow });
    expect(reminder.status).toBe(201);

    const res = await summaryFor(token);
    expect(res.status).toBe(200);
    expect(res.body.data.workload).toEqual({
      upcomingInterviews: 1,
      openTasks: 1,
      overdueTasks: 1,
      pendingReminders: 1,
    });
  });
});

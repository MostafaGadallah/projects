import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { prisma } from '../src/config/prisma';

/**
 * One owner with a full set of records, one stranger. Every route the stranger
 * calls against the owner's records must answer 404 and change nothing, and no
 * record may be attached to another account's application.
 */

let owner = '';
let stranger = '';
let companyId = '';
let applicationId = '';
let interviewId = '';
let taskId = '';
let reminderId = '';
let noteId = '';
let contactId = '';

const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

afterAll(async () => {
  await prisma.$disconnect();
});

async function register(name: string, email: string): Promise<string> {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password: 'secret123' });
  expect(res.status).toBe(201);
  return res.body.data.token;
}

function post(token: string, path: string, body: object) {
  return request(app).post(path).set('Authorization', `Bearer ${token}`).send(body);
}

beforeAll(async () => {
  owner = await register('Owner Account', 'owner-authz@example.com');
  stranger = await register('Stranger Account', 'stranger-authz@example.com');

  const company = await post(owner, '/api/companies', { name: 'Owner Co' });
  companyId = company.body.data.id;

  const application = await post(owner, '/api/applications', {
    companyId,
    positionTitle: 'Backend Engineer',
    status: 'INTERVIEW',
  });
  applicationId = application.body.data.id;

  const interview = await post(owner, '/api/interviews', { applicationId, scheduledAt: tomorrow });
  interviewId = interview.body.data.id;

  const task = await post(owner, '/api/tasks', { applicationId, title: 'Prepare answers' });
  taskId = task.body.data.id;

  const reminder = await post(owner, '/api/reminders', {
    applicationId,
    title: 'Follow up',
    remindAt: tomorrow,
  });
  reminderId = reminder.body.data.id;

  const note = await post(owner, '/api/notes', { applicationId, content: 'Recruiter prefers email' });
  noteId = note.body.data.id;

  const contact = await post(owner, '/api/contacts', { applicationId, name: 'Recruiter One' });
  contactId = contact.body.data.id;
});

describe('another account cannot reach the records', () => {
  it('hides interviews from reading, updating and deleting', async () => {
    const read = await request(app).get(`/api/interviews/${interviewId}`).set('Authorization', `Bearer ${stranger}`);
    expect(read.status).toBe(404);

    const update = await request(app)
      .put(`/api/interviews/${interviewId}`)
      .set('Authorization', `Bearer ${stranger}`)
      .send({ status: 'CANCELLED' });
    expect(update.status).toBe(404);

    const remove = await request(app).delete(`/api/interviews/${interviewId}`).set('Authorization', `Bearer ${stranger}`);
    expect(remove.status).toBe(404);

    const list = await request(app).get('/api/interviews').set('Authorization', `Bearer ${stranger}`);
    expect(list.body.data).toHaveLength(0);

    const stillThere = await request(app).get(`/api/interviews/${interviewId}`).set('Authorization', `Bearer ${owner}`);
    expect(stillThere.status).toBe(200);
    expect(stillThere.body.data.status).toBe('SCHEDULED');
  });

  it('hides tasks from reading, completing, updating and deleting', async () => {
    const read = await request(app).get(`/api/tasks/${taskId}`).set('Authorization', `Bearer ${stranger}`);
    expect(read.status).toBe(404);

    const complete = await request(app).patch(`/api/tasks/${taskId}/complete`).set('Authorization', `Bearer ${stranger}`);
    expect(complete.status).toBe(404);

    const update = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set('Authorization', `Bearer ${stranger}`)
      .send({ title: 'Hijacked' });
    expect(update.status).toBe(404);

    const remove = await request(app).delete(`/api/tasks/${taskId}`).set('Authorization', `Bearer ${stranger}`);
    expect(remove.status).toBe(404);

    const mine = await request(app).get(`/api/tasks/${taskId}`).set('Authorization', `Bearer ${owner}`);
    expect(mine.status).toBe(200);
    expect(mine.body.data.title).toBe('Prepare answers');
    expect(mine.body.data.status).toBe('PENDING');
  });

  it('hides reminders from updating, dismissing and deleting', async () => {
    const update = await request(app)
      .put(`/api/reminders/${reminderId}`)
      .set('Authorization', `Bearer ${stranger}`)
      .send({ title: 'Hijacked' });
    expect(update.status).toBe(404);

    const dismiss = await request(app)
      .patch(`/api/reminders/${reminderId}/dismiss`)
      .set('Authorization', `Bearer ${stranger}`);
    expect(dismiss.status).toBe(404);

    const remove = await request(app).delete(`/api/reminders/${reminderId}`).set('Authorization', `Bearer ${stranger}`);
    expect(remove.status).toBe(404);

    const mine = await request(app).get('/api/reminders').set('Authorization', `Bearer ${owner}`);
    const found = mine.body.data.find((r: { id: string }) => r.id === reminderId);
    expect(found.status).toBe('PENDING');
  });

  it('hides notes and contacts from reading, updating and deleting', async () => {
    const noteRead = await request(app).get(`/api/notes/${noteId}`).set('Authorization', `Bearer ${stranger}`);
    expect(noteRead.status).toBe(404);

    const noteUpdate = await request(app)
      .put(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${stranger}`)
      .send({ content: 'Hijacked' });
    expect(noteUpdate.status).toBe(404);

    const noteRemove = await request(app).delete(`/api/notes/${noteId}`).set('Authorization', `Bearer ${stranger}`);
    expect(noteRemove.status).toBe(404);

    const contactRead = await request(app).get(`/api/contacts/${contactId}`).set('Authorization', `Bearer ${stranger}`);
    expect(contactRead.status).toBe(404);

    const contactUpdate = await request(app)
      .put(`/api/contacts/${contactId}`)
      .set('Authorization', `Bearer ${stranger}`)
      .send({ name: 'Hijacked' });
    expect(contactUpdate.status).toBe(404);

    const contactRemove = await request(app).delete(`/api/contacts/${contactId}`).set('Authorization', `Bearer ${stranger}`);
    expect(contactRemove.status).toBe(404);

    const mineNote = await request(app).get(`/api/notes/${noteId}`).set('Authorization', `Bearer ${owner}`);
    expect(mineNote.status).toBe(200);
    expect(mineNote.body.data.content).toBe('Recruiter prefers email');
  });

  it('keeps the activity log to the account that owns the entries', async () => {
    const res = await request(app).get('/api/activity').set('Authorization', `Bearer ${stranger}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(0);

    const filtered = await request(app)
      .get(`/api/activity?applicationId=${applicationId}`)
      .set('Authorization', `Bearer ${stranger}`);
    expect(filtered.body.data).toHaveLength(0);
  });

  it('returns nothing when a list is filtered by another account id', async () => {
    const tasks = await request(app)
      .get(`/api/tasks?applicationId=${applicationId}`)
      .set('Authorization', `Bearer ${stranger}`);
    expect(tasks.body.data).toHaveLength(0);

    const notes = await request(app)
      .get(`/api/notes?applicationId=${applicationId}`)
      .set('Authorization', `Bearer ${stranger}`);
    expect(notes.body.data).toHaveLength(0);

    const applications = await request(app)
      .get(`/api/applications?companyId=${companyId}`)
      .set('Authorization', `Bearer ${stranger}`);
    expect(applications.body.data).toHaveLength(0);
  });
});

describe('records cannot be attached to another account application', () => {
  it('refuses a task, reminder, note or contact pointed at a foreign application', async () => {
    const task = await post(stranger, '/api/tasks', { applicationId, title: 'Cross tenant task' });
    expect(task.status).toBe(400);

    const reminder = await post(stranger, '/api/reminders', {
      applicationId,
      title: 'Cross tenant reminder',
      remindAt: tomorrow,
    });
    expect(reminder.status).toBe(400);

    const note = await post(stranger, '/api/notes', { applicationId, content: 'Cross tenant note' });
    expect(note.status).toBe(400);

    const contact = await post(stranger, '/api/contacts', { applicationId, name: 'Cross tenant contact' });
    expect(contact.status).toBe(400);

    const interview = await post(stranger, '/api/interviews', { applicationId, scheduledAt: tomorrow });
    expect(interview.status).toBe(404);
  });

  it('left the owner records untouched', async () => {
    const detail = await request(app).get(`/api/applications/${applicationId}`).set('Authorization', `Bearer ${owner}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data.tasks).toHaveLength(1);
    expect(detail.body.data.notes).toHaveLength(1);
    expect(detail.body.data.reminders).toHaveLength(1);
    expect(detail.body.data.interviews).toHaveLength(1);
    expect(detail.body.data.contacts).toHaveLength(1);
  });
});

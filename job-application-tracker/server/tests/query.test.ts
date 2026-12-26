import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { prisma } from '../src/config/prisma';

// A list endpoint that ignores a filter it does not understand answers the
// caller with rows that do not match, and one that ignores an unknown sort
// field answers in an order nobody asked for. Each list now says what it
// understands and refuses the rest.

let token = '';
let companyId = '';
let applicationId = '';

const auth = () => ({ Authorization: `Bearer ${token}` });

beforeAll(async () => {
  const registered = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Query Tester', email: 'query-tester@example.com', password: 'secret123' });
  expect(registered.status).toBe(201);
  token = registered.body.data.token;

  const company = await request(app).post('/api/companies').set(auth()).send({ name: 'Query Co' });
  expect(company.status).toBe(201);
  companyId = company.body.data.id;

  const application = await request(app)
    .post('/api/applications')
    .set(auth())
    .send({ companyId, positionTitle: 'Backend engineer', status: 'APPLIED' });
  expect(application.status).toBe(201);
  applicationId = application.body.data.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('list query strings', () => {
  it('accepts a real status filter and returns only those rows', async () => {
    const applied = await request(app).get('/api/applications?status=APPLIED').set(auth());
    expect(applied.status).toBe(200);
    expect(applied.body.data.map((a: { id: string }) => a.id)).toContain(applicationId);

    const rejected = await request(app).get('/api/applications?status=REJECTED').set(auth());
    expect(rejected.status).toBe(200);
    expect(rejected.body.data).toHaveLength(0);
  });

  it('refuses an unknown status instead of answering every row', async () => {
    const res = await request(app).get('/api/applications?status=SCREANING').set(auth());
    expect(res.status).toBe(400);
  });

  it('refuses an unknown sort field instead of sorting by something else', async () => {
    const res = await request(app).get('/api/applications?sortBy=salary').set(auth());
    expect(res.status).toBe(400);

    const ok = await request(app).get('/api/applications?sortBy=appliedAt&sortOrder=asc').set(auth());
    expect(ok.status).toBe(200);
  });

  it('refuses a page or limit that is not a whole number in range', async () => {
    expect((await request(app).get('/api/applications?page=abc').set(auth())).status).toBe(400);
    expect((await request(app).get('/api/applications?limit=0').set(auth())).status).toBe(400);
    expect((await request(app).get('/api/applications?limit=1000').set(auth())).status).toBe(400);

    const ok = await request(app).get('/api/applications?page=1&limit=5').set(auth());
    expect(ok.status).toBe(200);
    expect(ok.body.meta.limit).toBe(5);
  });

  it('refuses a query field the endpoint does not own', async () => {
    const res = await request(app).get('/api/applications?userId=someone-else').set(auth());
    expect(res.status).toBe(400);
  });

  it('holds the same rules on the other lists', async () => {
    expect((await request(app).get('/api/tasks?status=NOPE').set(auth())).status).toBe(400);
    expect((await request(app).get('/api/tasks?sortBy=title').set(auth())).status).toBe(400);
    expect((await request(app).get('/api/reminders?status=PENDING').set(auth())).status).toBe(200);
    expect((await request(app).get('/api/interviews?status=DONE').set(auth())).status).toBe(400);
    expect((await request(app).get('/api/companies?sortBy=name').set(auth())).status).toBe(200);
    expect((await request(app).get('/api/notes?sortBy=title').set(auth())).status).toBe(400);
    expect((await request(app).get('/api/contacts?applicationId=' + applicationId).set(auth())).status).toBe(200);
    expect((await request(app).get('/api/activity?action=APPLICATION_CREATED').set(auth())).status).toBe(200);
    expect((await request(app).get('/api/activity?action=MADE_UP').set(auth())).status).toBe(400);
  });
});

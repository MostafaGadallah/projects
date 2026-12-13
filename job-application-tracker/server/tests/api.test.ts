import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { prisma } from '../src/config/prisma';

let token = '';
let otherToken = '';
let companyId = '';
let applicationId = '';

afterAll(async () => {
  await prisma.$disconnect();
});

describe('health', () => {
  it('answers on /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('healthy');
    expect(res.body.service).toBe('Job Application Tracker API');
  });
});

describe('authentication', () => {
  it('registers a user and returns a token', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Yara Adel', email: 'yara@example.com', password: 'secret123' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user.email).toBe('yara@example.com');
    token = res.body.data.token;

    const other = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Hazem Nabil', email: 'hazem@example.com', password: 'secret123' });
    expect(other.status).toBe(201);
    otherToken = other.body.data.token;
  });

  it('rejects a short password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Short Pass', email: 'short@example.com', password: '123' });
    expect(res.status).toBe(400);
  });

  it('logs in and rejects a wrong password', async () => {
    const ok = await request(app).post('/api/auth/login').send({ email: 'yara@example.com', password: 'secret123' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.token).toEqual(expect.any(String));

    const bad = await request(app).post('/api/auth/login').send({ email: 'yara@example.com', password: 'wrongpass' });
    expect(bad.status).toBe(401);
  });

  it('returns the current user and refuses without a token', async () => {
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe('yara@example.com');

    const anonymous = await request(app).get('/api/auth/me');
    expect(anonymous.status).toBe(401);
  });
});

describe('companies and applications', () => {
  it('creates a company for the signed-in user', async () => {
    const res = await request(app)
      .post('/api/companies')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'FlyRank', website: 'https://flyrank.example', industry: 'Marketing' });

    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe('FlyRank');
    companyId = res.body.data.id;
  });

  it('lists only the companies of the caller', async () => {
    const mine = await request(app).get('/api/companies').set('Authorization', `Bearer ${token}`);
    expect(mine.status).toBe(200);
    const names = (mine.body.data ?? []).map((c: { name: string }) => c.name);
    expect(names).toContain('FlyRank');

    const theirs = await request(app).get('/api/companies').set('Authorization', `Bearer ${otherToken}`);
    const theirNames = (theirs.body.data ?? []).map((c: { name: string }) => c.name);
    expect(theirNames).not.toContain('FlyRank');
  });

  it('creates an application in SAVED', async () => {
    const res = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({ companyId, positionTitle: 'Backend Engineer', location: 'Remote', salary: '30000 EGP' });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('SAVED');
    expect(res.body.data.positionTitle).toBe('Backend Engineer');
    applicationId = res.body.data.id;
  });

  it('rejects an application without a company', async () => {
    const res = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${token}`)
      .send({ positionTitle: 'No company' });
    expect(res.status).toBe(400);
  });

  it('moves the application through a status change', async () => {
    const res = await request(app)
      .patch(`/api/applications/${applicationId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'INTERVIEW' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('INTERVIEW');

    const detail = await request(app).get(`/api/applications/${applicationId}`).set('Authorization', `Bearer ${token}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data.status).toBe('INTERVIEW');
  });

  it('rejects a status outside the allowed values', async () => {
    const res = await request(app)
      .patch(`/api/applications/${applicationId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'HIRED' });
    expect(res.status).toBe(400);
  });

  it('hides another user application', async () => {
    const res = await request(app).get(`/api/applications/${applicationId}`).set('Authorization', `Bearer ${otherToken}`);
    expect([403, 404]).toContain(res.status);
  });

  it('deletes the application and then answers 404', async () => {
    const del = await request(app).delete(`/api/applications/${applicationId}`).set('Authorization', `Bearer ${token}`);
    expect([200, 204]).toContain(del.status);

    const after = await request(app).get(`/api/applications/${applicationId}`).set('Authorization', `Bearer ${token}`);
    expect(after.status).toBe(404);
  });

  it('answers 404 with the shared shape for an unknown route', async () => {
    const res = await request(app).get('/api/definitely-not-here').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

describe('company deletion', () => {
  it('refuses to delete a company that still has applications and keeps them', async () => {
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Company Owner', email: 'company-owner@example.com', password: 'secret123' });
    const ownerToken = reg.body.data.token;

    const company = await request(app)
      .post('/api/companies')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Deletion Target Ltd' });
    const companyId = company.body.data.id;

    const application = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ companyId, positionTitle: 'Platform Engineer' });
    const applicationId = application.body.data.id;

    const deletion = await request(app)
      .delete(`/api/companies/${companyId}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(deletion.status).toBe(409);
    expect(deletion.body.error.message).toContain('1 application');

    const kept = await request(app)
      .get(`/api/applications/${applicationId}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(kept.status).toBe(200);
    expect(kept.body.data.id).toBe(applicationId);

    const companyKept = await request(app)
      .get(`/api/companies/${companyId}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(companyKept.status).toBe(200);
  });
});

describe('unknown fields on update', () => {
  it('rejects a field the update schema does not define', async () => {
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Strict User', email: 'strict-update@example.com', password: 'secret123' });
    const strictToken = reg.body.data.token;

    const company = await request(app)
      .post('/api/companies')
      .set('Authorization', `Bearer ${strictToken}`)
      .send({ name: 'Strict Co' });

    const application = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${strictToken}`)
      .send({ companyId: company.body.data.id, positionTitle: 'Backend Engineer' });
    const applicationId = application.body.data.id;

    const res = await request(app)
      .put(`/api/applications/${applicationId}`)
      .set('Authorization', `Bearer ${strictToken}`)
      .send({ salaryExpectation: 42000 });
    expect(res.status).toBe(400);

    const companyRes = await request(app)
      .put(`/api/companies/${company.body.data.id}`)
      .set('Authorization', `Bearer ${strictToken}`)
      .send({ employees: 200 });
    expect(companyRes.status).toBe(400);

    const renamed = await request(app)
      .put(`/api/applications/${applicationId}`)
      .set('Authorization', `Bearer ${strictToken}`)
      .send({ positionTitle: 'Senior Backend Engineer' });
    expect(renamed.status).toBe(200);
    expect(renamed.body.data.positionTitle).toBe('Senior Backend Engineer');
  });
});

describe('a stage is only changed through the status endpoint', () => {
  it('refuses a status on the general update instead of answering 200 and doing nothing', async () => {
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Stage User', email: 'stage-user@example.com', password: 'secret123' });
    const stageToken = reg.body.data.token;

    const company = await request(app)
      .post('/api/companies')
      .set('Authorization', `Bearer ${stageToken}`)
      .send({ name: 'Stage Co' });
    const application = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${stageToken}`)
      .send({ companyId: company.body.data.id, positionTitle: 'Backend Engineer' });
    const applicationId = application.body.data.id;

    const viaUpdate = await request(app)
      .put(`/api/applications/${applicationId}`)
      .set('Authorization', `Bearer ${stageToken}`)
      .send({ status: 'OFFER' });
    expect(viaUpdate.status).toBe(400);

    const unchanged = await request(app)
      .get(`/api/applications/${applicationId}`)
      .set('Authorization', `Bearer ${stageToken}`);
    expect(unchanged.body.data.status).toBe('SAVED');

    const viaStatus = await request(app)
      .patch(`/api/applications/${applicationId}/status`)
      .set('Authorization', `Bearer ${stageToken}`)
      .send({ status: 'OFFER' });
    expect(viaStatus.status).toBe(200);
    expect(viaStatus.body.data.status).toBe('OFFER');
  });
});

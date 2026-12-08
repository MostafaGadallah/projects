import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/prisma';

const future = (days: number) => new Date(Date.now() + days * 86400000).toISOString();

let organizerToken: string;
let otherOrganizerToken: string;
let attendeeToken: string;
let secondAttendeeToken: string;
let categoryId: string;
let eventId: string;
let ticketCode: string;

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

const register = async (name: string, email: string, role: 'ORGANIZER' | 'ATTENDEE') => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password: 'password123', role });

  expect(res.status).toBe(201);
  expect(res.body.data.user.role).toBe(role);
  return res.body.data.token as string;
};

beforeAll(async () => {
  await prisma.checkIn.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.registration.deleteMany();
  await prisma.activityLog.deleteMany();
  await prisma.eventStaff.deleteMany();
  await prisma.event.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  organizerToken = await register('Organizer One', 'org1@test.local', 'ORGANIZER');
  otherOrganizerToken = await register('Organizer Two', 'org2@test.local', 'ORGANIZER');
  attendeeToken = await register('Attendee One', 'att1@test.local', 'ATTENDEE');
  secondAttendeeToken = await register('Attendee Two', 'att2@test.local', 'ATTENDEE');
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('health and accounts', () => {
  test('health endpoint reports UP', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('UP');
  });

  test('login returns a token for a registered account', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'att1@test.local', password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeDefined();
  });

  test('login rejects a wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'att1@test.local', password: 'nope' });
    expect(res.status).toBe(401);
  });
});

describe('event lifecycle', () => {
  test('an organizer creates a category', async () => {
    const res = await request(app)
      .post('/api/categories')
      .set(auth(organizerToken))
      .send({ name: 'Technology', slug: 'tech', description: 'Tech events' });

    expect(res.status).toBe(201);
    categoryId = res.body.data.id;
  });

  test('a new event starts as a DRAFT', async () => {
    const res = await request(app)
      .post('/api/events')
      .set(auth(organizerToken))
      .send({
        title: 'Tech Summit 2027',
        description: 'Premier tech conference for software engineers',
        location: 'Convention Center Hall A',
        startDate: future(1),
        endDate: future(2),
        capacity: 1,
        categoryId,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('DRAFT');
    eventId = res.body.data.id;
  });

  test('registering for a draft event is refused', async () => {
    const res = await request(app).post(`/api/events/${eventId}/register`).set(auth(attendeeToken));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('EVENT_NOT_PUBLISHED');
  });

  test('the organizer publishes the event', async () => {
    const res = await request(app).post(`/api/events/${eventId}/publish`).set(auth(organizerToken));
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('PUBLISHED');
  });

  test('an attendee registers and gets a ticket code', async () => {
    const res = await request(app).post(`/api/events/${eventId}/register`).set(auth(attendeeToken));
    expect(res.status).toBe(201);
    expect(res.body.data.ticket.ticketCode).toMatch(/^TKT-/);
    ticketCode = res.body.data.ticket.ticketCode;
  });

  test('the same attendee cannot register twice', async () => {
    const res = await request(app).post(`/api/events/${eventId}/register`).set(auth(attendeeToken));
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ALREADY_REGISTERED');
  });

  test('a full event rejects further registrations', async () => {
    const res = await request(app).post(`/api/events/${eventId}/register`).set(auth(secondAttendeeToken));
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_FULL');
  });
});

describe('tickets and check-in', () => {
  test('the attendee sees a QR code for the ticket', async () => {
    const res = await request(app).get('/api/tickets/me').set(auth(attendeeToken));
    expect(res.status).toBe(200);
    expect(res.body.data[0].qrCodeDataUrl.startsWith('data:image/png')).toBe(true);
  });

  test('the organizer validates the ticket code', async () => {
    const res = await request(app)
      .post('/api/tickets/validate')
      .set(auth(organizerToken))
      .send({ ticketCode });

    expect(res.status).toBe(200);
    expect(res.body.data.valid).toBe(true);
  });

  test('check-in succeeds once', async () => {
    const res = await request(app)
      .post(`/api/events/${eventId}/check-in`)
      .set(auth(organizerToken))
      .send({ ticketCode });

    expect(res.status).toBe(200);
    expect(res.body.data.ticketCode).toBe(ticketCode);
  });

  test('a second check-in is refused', async () => {
    const res = await request(app)
      .post(`/api/events/${eventId}/check-in`)
      .set(auth(organizerToken))
      .send({ ticketCode });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('TICKET_ALREADY_USED');
  });

  test('another organizer cannot check in on this event', async () => {
    const res = await request(app)
      .post(`/api/events/${eventId}/check-in`)
      .set(auth(otherOrganizerToken))
      .send({ ticketCode });

    expect(res.status).toBe(403);
  });

  test('check-in summary reports the attendance numbers', async () => {
    const res = await request(app)
      .get(`/api/events/${eventId}/check-in-summary`)
      .set(auth(organizerToken));

    expect(res.status).toBe(200);
    expect(res.body.data.totalRegistrations).toBe(1);
    expect(res.body.data.checkedIn).toBe(1);
  });
});

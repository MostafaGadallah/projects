import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/prisma';

const future = (days: number) => new Date(Date.now() + days * 86400000).toISOString();
const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

let organizerToken = '';
let attendeeToken = '';
let categoryId = '';
let eventId = '';

beforeAll(async () => {
  await prisma.checkIn.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.registration.deleteMany();
  await prisma.activityLog.deleteMany();
  await prisma.eventStaff.deleteMany();
  await prisma.event.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  organizerToken = (await request(app).post('/api/auth/register').send({ name: 'Cancel Org', email: 'cancel.org@test.local', password: 'password123', role: 'ORGANIZER' })).body.data.token;
  attendeeToken = (await request(app).post('/api/auth/register').send({ name: 'Cancel Att', email: 'cancel.att@test.local', password: 'password123', role: 'ATTENDEE' })).body.data.token;

  categoryId = (await request(app).post('/api/categories').set(auth(organizerToken)).send({ name: 'Cancellation', slug: 'cancellation', description: 'Cancellation tests' })).body.data.id;

  const event = await request(app).post('/api/events').set(auth(organizerToken)).send({
    title: 'Event To Cancel',
    description: 'An event that will be cancelled after someone registers',
    startDate: future(10),
    endDate: future(11),
    location: 'Hall A',
    capacity: 5,
    categoryId,
    price: 0,
  });
  eventId = event.body.data.id;

  await request(app).post(`/api/events/${eventId}/publish`).set(auth(organizerToken)).expect(200);
  await request(app).post(`/api/events/${eventId}/register`).set(auth(attendeeToken)).expect(201);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('cancelling an event', () => {
  it('cancels the registrations that were still active', async () => {
    const before = await prisma.registration.findMany({ where: { eventId } });
    expect(before).toHaveLength(1);
    expect(before[0]!.status).toBe('ACTIVE');

    const res = await request(app).post(`/api/events/${eventId}/cancel`).set(auth(organizerToken));
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('CANCELLED');

    const after = await prisma.registration.findMany({ where: { eventId } });
    expect(after[0]!.status).toBe('CANCELLED');
  });

  it('shows nobody as registered on the attendee list afterwards', async () => {
    const res = await request(app)
      .get(`/api/events/${eventId}/attendees`)
      .set(auth(organizerToken));

    expect(res.status).toBe(200);
    const statuses = (res.body.data as Array<{ registrationStatus: string }>).map(
      (row) => row.registrationStatus
    );
    expect(statuses).not.toContain('ACTIVE');
  });

  it('refuses a new registration and a check-in for the cancelled event', async () => {
    const register = await request(app).post(`/api/events/${eventId}/register`).set(auth(attendeeToken));
    expect(register.status).toBe(400);
    expect(register.body.error.code).toBe('EVENT_NOT_PUBLISHED');

    const ticket = await prisma.ticket.findFirst({ where: { registration: { eventId } } });
    const checkIn = await request(app)
      .post(`/api/events/${eventId}/check-in`)
      .set(auth(organizerToken))
      .send({ ticketCode: ticket!.ticketCode });
    expect(checkIn.status).toBe(400);
  });
});

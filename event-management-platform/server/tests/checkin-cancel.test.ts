import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/prisma';

const future = (days: number) => new Date(Date.now() + days * 86400000).toISOString();
const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

let organizerToken = '';
let attendeeToken = '';
let secondToken = '';
let eventId = '';
let attendeeTicket = '';

beforeAll(async () => {
  await prisma.checkIn.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.registration.deleteMany();
  await prisma.activityLog.deleteMany();
  await prisma.eventStaff.deleteMany();
  await prisma.event.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  organizerToken = (await request(app).post('/api/auth/register').send({ name: 'Scan Org', email: 'scan.org@test.local', password: 'password123', role: 'ORGANIZER' })).body.data.token;
  attendeeToken = (await request(app).post('/api/auth/register').send({ name: 'Scan Att', email: 'scan.att@test.local', password: 'password123', role: 'ATTENDEE' })).body.data.token;
  secondToken = (await request(app).post('/api/auth/register').send({ name: 'Scan Two', email: 'scan.two@test.local', password: 'password123', role: 'ATTENDEE' })).body.data.token;

  const categoryId = (await request(app).post('/api/categories').set(auth(organizerToken)).send({ name: 'Scanning', slug: 'scanning', description: 'Check-in tests' })).body.data.id;

  const event = await request(app).post('/api/events').set(auth(organizerToken)).send({
    title: 'Event With A Door',
    description: 'An event people arrive at',
    startDate: future(3),
    endDate: future(4),
    location: 'Hall B',
    capacity: 10,
    categoryId,
    price: 0,
  });
  eventId = event.body.data.id;
  await request(app).post(`/api/events/${eventId}/publish`).set(auth(organizerToken)).expect(200);

  const first = await request(app).post(`/api/events/${eventId}/register`).set(auth(attendeeToken)).expect(201);
  attendeeTicket = first.body.data.ticket.ticketCode;
  await request(app).post(`/api/events/${eventId}/register`).set(auth(secondToken)).expect(201);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('cancelling after the door', () => {
  it('lets the organizer scan the ticket once', async () => {
    const res = await request(app)
      .post(`/api/events/${eventId}/check-in`)
      .set(auth(organizerToken))
      .send({ ticketCode: attendeeTicket });
    expect(res.status).toBe(200);
    expect(res.body.data.attendee.email).toBe('scan.att@test.local');
  });

  it('refuses to cancel a registration whose ticket was already scanned', async () => {
    // Cancelling here would take someone who is standing in the room out of the
    // attendance count while the check-in row says they arrived.
    const res = await request(app)
      .post(`/api/events/${eventId}/cancel-registration`)
      .set(auth(attendeeToken));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ALREADY_CHECKED_IN');
  });

  it('still counts the person who arrived', async () => {
    const summary = await request(app).get(`/api/events/${eventId}/check-in-summary`).set(auth(organizerToken));
    expect(summary.status).toBe(200);
    expect(summary.body.data.checkedIn).toBe(1);
    expect(summary.body.data.activeRegistrations).toBe(2);
  });

  it('still lets an attendee who never arrived cancel', async () => {
    const res = await request(app)
      .post(`/api/events/${eventId}/cancel-registration`)
      .set(auth(secondToken));

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('CANCELLED');

    const summary = await request(app).get(`/api/events/${eventId}/check-in-summary`).set(auth(organizerToken));
    expect(summary.body.data.activeRegistrations).toBe(1);
    expect(summary.body.data.cancelledRegistrations).toBe(1);
  });
});

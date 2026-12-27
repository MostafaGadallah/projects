import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/prisma';

// Two staff scanning one ticket at the same moment is the normal case at a door.
// It used to answer the later scans with a 500, because both scans opened an
// interactive SQLite transaction and waited on each other until Prisma timed
// out. The scans of one ticket now run one at a time and the extras get the
// same answer a sequential second scan gets.

const future = (days: number) => new Date(Date.now() + days * 86400000).toISOString();
const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

describe('concurrent check-in of one ticket', () => {
  let organizerToken = '';
  let attendeeToken = '';
  let eventId = '';
  let ticketCode = '';

  beforeAll(async () => {
    await prisma.checkIn.deleteMany();
    await prisma.ticket.deleteMany();
    await prisma.registration.deleteMany();
    await prisma.activityLog.deleteMany();
    await prisma.eventStaff.deleteMany();
    await prisma.event.deleteMany();
    await prisma.category.deleteMany();
    await prisma.user.deleteMany();

    const organizer = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Race Organizer', email: 'race-org@test.local', password: 'password123', role: 'ORGANIZER' });
    organizerToken = organizer.body.data.token;

    const attendee = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Race Attendee', email: 'race-att@test.local', password: 'password123', role: 'ATTENDEE' });
    attendeeToken = attendee.body.data.token;

    const category = await request(app)
      .post('/api/categories')
      .set(auth(organizerToken))
      .send({ name: 'Race Category', slug: 'race-category' });

    const event = await request(app)
      .post('/api/events')
      .set(auth(organizerToken))
      .send({
        title: 'Race Event',
        description: 'One ticket, four scanners',
        categoryId: category.body.data.id,
        startDate: future(5),
        endDate: future(6),
        location: 'Door A',
        capacity: 10,
      });
    eventId = event.body.data.id;

    await request(app).post(`/api/events/${eventId}/publish`).set(auth(organizerToken));
    const registration = await request(app).post(`/api/events/${eventId}/register`).set(auth(attendeeToken));
    ticketCode = registration.body.data.ticket.ticketCode;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  test('four scanners at once let exactly one in', async () => {
    const scans = await Promise.all(
      [1, 2, 3, 4].map(() =>
        request(app).post(`/api/events/${eventId}/check-in`).set(auth(organizerToken)).send({ ticketCode })
      )
    );

    const statuses = scans.map((res) => res.status).sort();
    expect(statuses).toEqual([200, 409, 409, 409]);

    for (const res of scans.filter((r) => r.status === 409)) {
      expect(res.body.error.code).toBe('TICKET_ALREADY_USED');
    }

    expect(await prisma.checkIn.count()).toBe(1);
  });

  test('a scan after the burst still gets the same 409, not a 500', async () => {
    const again = await request(app)
      .post(`/api/events/${eventId}/check-in`)
      .set(auth(organizerToken))
      .send({ ticketCode });

    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe('TICKET_ALREADY_USED');
  });
});

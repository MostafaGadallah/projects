import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/prisma';

const future = (days: number) => new Date(Date.now() + days * 86400000).toISOString();
const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

let organizerToken: string;
let otherOrganizerToken: string;
let attendeeToken: string;
let secondAttendeeToken: string;
let categoryId: string;
let eventId: string;
let ticketId: string;

const register = async (name: string, email: string, role: 'ORGANIZER' | 'ATTENDEE') => {
  const res = await request(app).post('/api/auth/register').send({ name, email, password: 'password123', role });
  expect(res.status).toBe(201);
  return res.body.data.token as string;
};

const createEvent = async (token: string, overrides: Record<string, unknown> = {}) => {
  const res = await request(app)
    .post('/api/events')
    .set(auth(token))
    .send({
      title: 'Coverage Summit',
      description: 'An event created by the coverage suite for testing.',
      location: 'Cairo Convention Centre',
      startDate: future(10),
      endDate: future(11),
      capacity: 50,
      categoryId,
      ...overrides,
    });
  return res;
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

  organizerToken = await register('Cov Organizer', 'cov-org@test.local', 'ORGANIZER');
  otherOrganizerToken = await register('Cov Other Organizer', 'cov-org2@test.local', 'ORGANIZER');
  attendeeToken = await register('Cov Attendee', 'cov-att@test.local', 'ATTENDEE');
  secondAttendeeToken = await register('Cov Second Attendee', 'cov-att2@test.local', 'ATTENDEE');

  const category = await request(app)
    .post('/api/categories')
    .set(auth(organizerToken))
    .send({ name: 'Coverage Category', slug: 'coverage-category', description: 'Category for the coverage suite' });
  expect(category.status).toBe(201);
  categoryId = category.body.data.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('categories', () => {
  test('an attendee cannot create a category', async () => {
    const res = await request(app)
      .post('/api/categories')
      .set(auth(attendeeToken))
      .send({ name: 'Refused Category', slug: 'refused-category' });
    expect(res.status).toBe(403);
  });

  test('an organizer renames a category and the list shows it', async () => {
    const res = await request(app)
      .put(`/api/categories/${categoryId}`)
      .set(auth(organizerToken))
      .send({ name: 'Coverage Category Renamed' });
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('Coverage Category Renamed');

    const list = await request(app).get('/api/categories');
    expect(list.body.data.some((c: { name: string }) => c.name === 'Coverage Category Renamed')).toBe(true);
  });

  test('an unknown category answers 404', async () => {
    const res = await request(app).get('/api/categories/00000000-0000-4000-8000-000000000000');
    expect(res.status).toBe(404);
  });

  test('only an admin can delete a category', async () => {
    const spare = await request(app)
      .post('/api/categories')
      .set(auth(organizerToken))
      .send({ name: 'Spare Category', slug: 'spare-category' });
    const spareId = spare.body.data.id;

    const refused = await request(app).delete(`/api/categories/${spareId}`).set(auth(organizerToken));
    expect(refused.status).toBe(403);

    const user = await prisma.user.findFirst({ where: { email: 'cov-org@test.local' } });
    await prisma.user.update({ where: { id: user!.id }, data: { role: 'ADMIN' } });
    const adminToken = await (await request(app).post('/api/auth/login').send({ email: 'cov-org@test.local', password: 'password123' })).body.data.token;

    const removed = await request(app).delete(`/api/categories/${spareId}`).set(auth(adminToken));
    expect(removed.status).toBe(200);

    await prisma.user.update({ where: { id: user!.id }, data: { role: 'ORGANIZER' } });
  });
});

describe('events', () => {
  test('an attendee cannot create an event', async () => {
    const res = await createEvent(attendeeToken);
    expect(res.status).toBe(403);
  });

  test('an end date before the start date is rejected', async () => {
    const res = await createEvent(organizerToken, { startDate: future(12), endDate: future(11) });
    expect(res.status).toBe(422);
  });

  test('a new event is a draft and stays out of the public listing', async () => {
    const created = await createEvent(organizerToken, { title: 'Coverage Draft Event' });
    expect(created.status).toBe(201);
    expect(created.body.data.status).toBe('DRAFT');
    eventId = created.body.data.id;

    const list = await request(app).get('/api/events?limit=100');
    expect(list.status).toBe(200);
    expect(list.body.data.items.some((e: { id: string }) => e.id === eventId)).toBe(false);
  });

  test('publishing puts the event in the public listing', async () => {
    const published = await request(app).post(`/api/events/${eventId}/publish`).set(auth(organizerToken));
    expect(published.status).toBe(200);

    const list = await request(app).get('/api/events?limit=100');
    expect(list.body.data.items.some((e: { id: string }) => e.id === eventId)).toBe(true);
  });

  test('my-events lists the organizer event and not another organizer', async () => {
    const mine = await request(app).get('/api/events/my-events').set(auth(organizerToken));
    expect(mine.status).toBe(200);
    expect(mine.body.data.some((e: { id: string }) => e.id === eventId)).toBe(true);

    const theirs = await request(app).get('/api/events/my-events').set(auth(otherOrganizerToken));
    expect(theirs.body.data.some((e: { id: string }) => e.id === eventId)).toBe(false);
  });

  test('another organizer cannot edit the event', async () => {
    const res = await request(app)
      .put(`/api/events/${eventId}`)
      .set(auth(otherOrganizerToken))
      .send({ title: 'Hijacked Title' });
    expect(res.status).toBe(403);
  });

  test('the owner edits the title', async () => {
    const res = await request(app)
      .put(`/api/events/${eventId}`)
      .set(auth(organizerToken))
      .send({ title: 'Coverage Draft Event Updated' });
    expect(res.status).toBe(200);
    expect(res.body.data.title).toBe('Coverage Draft Event Updated');
  });

  test('an attendee registers and the ticket appears in their list', async () => {
    const reg = await request(app).post(`/api/events/${eventId}/register`).set(auth(attendeeToken));
    expect([200, 201]).toContain(reg.status);

    const tickets = await request(app).get('/api/tickets/me').set(auth(attendeeToken));
    expect(tickets.status).toBe(200);
    const list = Array.isArray(tickets.body.data) ? tickets.body.data : tickets.body.data.items;
    expect(list.length).toBeGreaterThan(0);
    ticketId = list[0].id;

    const registrations = await request(app).get('/api/me/registrations/me').set(auth(attendeeToken));
    expect(registrations.status).toBe(200);
  });

  test('another attendee cannot read that ticket', async () => {
    const res = await request(app).get(`/api/tickets/${ticketId}`).set(auth(secondAttendeeToken));
    expect(res.status).toBe(403);
  });

  test('validating an unknown ticket code is refused', async () => {
    const res = await request(app)
      .post('/api/tickets/validate')
      .set(auth(organizerToken))
      .send({ code: 'NOT-A-REAL-CODE' });
    expect([400, 404, 422]).toContain(res.status);
    expect(res.body.success).toBe(false);
  });

  test('cancelling the event blocks new registrations', async () => {
    const cancelled = await request(app).post(`/api/events/${eventId}/cancel`).set(auth(organizerToken));
    expect(cancelled.status).toBe(200);

    const late = await request(app).post(`/api/events/${eventId}/register`).set(auth(secondAttendeeToken));
    expect([400, 409]).toContain(late.status);
  });

  test('the attendee list is organizer-only', async () => {
    const refused = await request(app).get(`/api/events/${eventId}/attendees`).set(auth(attendeeToken));
    expect(refused.status).toBe(403);

    const allowed = await request(app).get(`/api/events/${eventId}/attendees`).set(auth(organizerToken));
    expect(allowed.status).toBe(200);
  });

  test('auth me returns the signed-in profile and refuses without a token', async () => {
    const me = await request(app).get('/api/auth/me').set(auth(attendeeToken));
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe('cov-att@test.local');

    const anonymous = await request(app).get('/api/auth/me');
    expect(anonymous.status).toBe(401);
  });

  test('an unknown event answers 404', async () => {
    const res = await request(app).get('/api/events/00000000-0000-4000-8000-000000000000');
    expect(res.status).toBe(404);
  });
});

describe('capacity, tickets and summaries', () => {
  let smallEventId: string;
  let smallEventTicketCode: string;

  test('a one-seat event takes one attendee and refuses the next', async () => {
    const created = await createEvent(organizerToken, { title: 'Coverage Single Seat', capacity: 1 });
    expect(created.status).toBe(201);
    smallEventId = created.body.data.id;

    const published = await request(app).post(`/api/events/${smallEventId}/publish`).set(auth(organizerToken));
    expect(published.status).toBe(200);

    const first = await request(app).post(`/api/events/${smallEventId}/register`).set(auth(attendeeToken));
    expect([200, 201]).toContain(first.status);

    const second = await request(app).post(`/api/events/${smallEventId}/register`).set(auth(secondAttendeeToken));
    expect([400, 409]).toContain(second.status);
  });

  test('another organizer cannot publish the event', async () => {
    const other = await createEvent(organizerToken, { title: 'Coverage Publish Guard' });
    const res = await request(app).post(`/api/events/${other.body.data.id}/publish`).set(auth(otherOrganizerToken));
    expect(res.status).toBe(403);
  });

  test('a real ticket code validates and reports the attendee', async () => {
    const tickets = await request(app).get('/api/tickets/me').set(auth(attendeeToken));
    const list = Array.isArray(tickets.body.data) ? tickets.body.data : tickets.body.data.items;
    const ticket = list.find((t: { registration: { event: { id: string } } }) => t.registration.event.id === smallEventId);
    expect(ticket).toBeDefined();
    smallEventTicketCode = ticket.ticketCode;

    const res = await request(app)
      .post('/api/tickets/validate')
      .set(auth(organizerToken))
      .send({ ticketCode: smallEventTicketCode });
    expect(res.status).toBe(200);
    expect(res.body.data.valid).toBe(true);
    expect(res.body.data.attendeeName).toBe('Cov Attendee');
  });

  test('an organizer of another event cannot validate that ticket', async () => {
    const res = await request(app)
      .post('/api/tickets/validate')
      .set(auth(otherOrganizerToken))
      .send({ ticketCode: smallEventTicketCode });
    expect(res.status).toBe(403);
  });

  test('the summary reports the registration before check-in', async () => {
    const res = await request(app)
      .get(`/api/events/${smallEventId}/check-in-summary`)
      .set(auth(organizerToken));
    expect(res.status).toBe(200);
    expect(res.body.data.totalRegistrations).toBe(1);
    expect(res.body.data.checkedIn).toBe(0);
  });

  test('search narrows the public listing by title', async () => {
    const res = await request(app).get('/api/events?search=Single%20Seat&limit=100');
    expect(res.status).toBe(200);
    expect(res.body.data.items.some((e: { id: string }) => e.id === smallEventId)).toBe(true);
  });
});

describe('registration cancellation', () => {
  test('cancelling a registration frees the seat and the ticket stops validating', async () => {
    const created = await createEvent(organizerToken, { title: 'Coverage Cancel Seat', capacity: 1 });
    const cancelEventId = created.body.data.id;
    await request(app).post(`/api/events/${cancelEventId}/publish`).set(auth(organizerToken));

    const reg = await request(app).post(`/api/events/${cancelEventId}/register`).set(auth(attendeeToken));
    expect([200, 201]).toContain(reg.status);

    const tickets = await request(app).get('/api/tickets/me').set(auth(attendeeToken));
    const list = Array.isArray(tickets.body.data) ? tickets.body.data : tickets.body.data.items;
    const ticket = list.find((t: { registration: { event: { id: string } } }) => t.registration.event.id === cancelEventId);
    const code = ticket.ticketCode;

    const cancelled = await request(app)
      .post(`/api/events/${cancelEventId}/cancel-registration`)
      .set(auth(attendeeToken));
    expect(cancelled.status).toBe(200);

    const validate = await request(app)
      .post('/api/tickets/validate')
      .set(auth(organizerToken))
      .send({ ticketCode: code });
    expect([400, 404]).toContain(validate.status);

    const second = await request(app).post(`/api/events/${cancelEventId}/register`).set(auth(secondAttendeeToken));
    expect([200, 201]).toContain(second.status);
  });

  test('cancelling a registration that does not exist answers 404', async () => {
    const created = await createEvent(organizerToken, { title: 'Coverage No Registration' });
    const res = await request(app)
      .post(`/api/events/${created.body.data.id}/cancel-registration`)
      .set(auth(attendeeToken));
    expect(res.status).toBe(404);
  });
});

describe('visibility and listing metadata', () => {
  test('a draft is hidden from an attendee and visible to its organizer', async () => {
    const created = await createEvent(organizerToken, { title: 'Coverage Hidden Draft' });
    const draftId = created.body.data.id;

    const asAttendee = await request(app).get(`/api/events/${draftId}`).set(auth(attendeeToken));
    expect(asAttendee.status).toBe(403);

    const asOwner = await request(app).get(`/api/events/${draftId}`).set(auth(organizerToken));
    expect(asOwner.status).toBe(200);
    expect(asOwner.body.data.status).toBe('DRAFT');
  });

  test('the public listing reports pagination metadata', async () => {
    const res = await request(app).get('/api/events?page=1&limit=2');
    expect(res.status).toBe(200);
    expect(res.body.data.pagination.page).toBe(1);
    expect(res.body.data.pagination.limit).toBe(2);
    expect(res.body.data.pagination.total).toBeGreaterThan(0);
    expect(res.body.data.items.length).toBeLessThanOrEqual(2);
  });
});

describe('assigned check-in staff', () => {
  test('a staff member assigned to the event can validate a ticket', async () => {
    const staffToken = await register('Cov Staff', 'cov-staff@test.local', 'ATTENDEE');
    const created = await createEvent(organizerToken, { title: 'Coverage Staffed Event' });
    const staffedEventId = created.body.data.id;
    await request(app).post(`/api/events/${staffedEventId}/publish`).set(auth(organizerToken));

    await request(app).post(`/api/events/${staffedEventId}/register`).set(auth(attendeeToken));
    const tickets = await request(app).get('/api/tickets/me').set(auth(attendeeToken));
    const list = Array.isArray(tickets.body.data) ? tickets.body.data : tickets.body.data.items;
    const ticket = list.find((t: { registration: { event: { id: string } } }) => t.registration.event.id === staffedEventId);

    const beforeAssignment = await request(app)
      .post('/api/tickets/validate')
      .set(auth(staffToken))
      .send({ ticketCode: ticket.ticketCode });
    expect(beforeAssignment.status).toBe(403);

    const staffUser = await prisma.user.findFirst({ where: { email: 'cov-staff@test.local' } });
    await prisma.eventStaff.create({ data: { eventId: staffedEventId, userId: staffUser!.id, role: 'CHECK_IN_STAFF' } });

    const afterAssignment = await request(app)
      .post('/api/tickets/validate')
      .set(auth(staffToken))
      .send({ ticketCode: ticket.ticketCode });
    expect(afterAssignment.status).toBe(200);
    expect(afterAssignment.body.data.valid).toBe(true);
  });
});

describe('category deletion safety', () => {
  test('deleting a category that still has events is refused with 409', async () => {
    const category = await request(app)
      .post('/api/categories')
      .set(auth(organizerToken))
      .send({ name: 'Coverage Busy Category', slug: 'coverage-busy-category' });
    expect(category.status).toBe(201);
    const busyId = category.body.data.id;

    const created = await request(app)
      .post('/api/events')
      .set(auth(organizerToken))
      .send({
        title: 'Coverage Busy Event',
        description: 'An event that keeps its category from being deleted.',
        location: 'Cairo',
        startDate: future(20),
        endDate: future(21),
        capacity: 10,
        categoryId: busyId,
      });
    expect(created.status).toBe(201);

    const user = await prisma.user.findFirst({ where: { email: 'cov-org@test.local' } });
    await prisma.user.update({ where: { id: user!.id }, data: { role: 'ADMIN' } });
    const adminToken = await (await request(app).post('/api/auth/login').send({ email: 'cov-org@test.local', password: 'password123' })).body.data.token;

    const res = await request(app).delete(`/api/categories/${busyId}`).set(auth(adminToken));
    expect(res.status).toBe(409);
    expect(res.body.error.message).toContain('event');

    await prisma.user.update({ where: { id: user!.id }, data: { role: 'ORGANIZER' } });
  });
});

describe('query parameter validation', () => {
  test('a non-numeric limit answers 422 instead of crashing', async () => {
    const res = await request(app).get('/api/events?limit=abc');
    expect(res.status).toBe(422);
  });

  test('an unparseable date filter answers 422', async () => {
    const res = await request(app).get('/api/events?startDate=garbage');
    expect(res.status).toBe(422);
  });

  test('a negative page is clamped and an oversized limit is capped', async () => {
    const negative = await request(app).get('/api/events?page=-1');
    expect(negative.status).toBe(200);
    expect(negative.body.data.pagination.page).toBe(1);

    const big = await request(app).get('/api/events?limit=999');
    expect(big.status).toBe(200);
    expect(big.body.data.pagination.limit).toBe(100);
  });
});

describe('publish state machine', () => {
  test('a cancelled event cannot be published again and a published one cannot be re-published', async () => {
    const created = await createEvent(organizerToken, { title: 'Coverage Lifecycle' });
    const id = created.body.data.id;

    const first = await request(app).post(`/api/events/${id}/publish`).set(auth(organizerToken));
    expect(first.status).toBe(200);

    const again = await request(app).post(`/api/events/${id}/publish`).set(auth(organizerToken));
    expect(again.status).toBe(409);

    const cancelled = await request(app).post(`/api/events/${id}/cancel`).set(auth(organizerToken));
    expect(cancelled.status).toBe(200);

    const republish = await request(app).post(`/api/events/${id}/publish`).set(auth(organizerToken));
    expect(republish.status).toBe(400);

    const listing = await request(app).get('/api/events?limit=100');
    expect(listing.body.data.items.some((e: { id: string }) => e.id === id)).toBe(false);
  });
});

describe('event update guards', () => {
  test('an update cannot put the end date before the start date', async () => {
    const created = await createEvent(organizerToken, { title: 'Coverage Date Guard' });
    const id = created.body.data.id;
    const start = new Date(created.body.data.startDate).getTime();

    const res = await request(app)
      .put(`/api/events/${id}`)
      .set(auth(organizerToken))
      .send({ endDate: new Date(start - 86400000).toISOString() });
    expect(res.status).toBe(400);

    const after = await request(app).get(`/api/events/${id}`).set(auth(organizerToken));
    expect(new Date(after.body.data.endDate).getTime()).toBeGreaterThan(start);
  });

  test('an update cannot shrink capacity below the people already registered', async () => {
    const created = await createEvent(organizerToken, { title: 'Coverage Capacity Guard', capacity: 5 });
    const id = created.body.data.id;
    await request(app).post(`/api/events/${id}/publish`).set(auth(organizerToken));

    const first = await request(app).post(`/api/events/${id}/register`).set(auth(attendeeToken));
    expect([200, 201]).toContain(first.status);
    const second = await request(app).post(`/api/events/${id}/register`).set(auth(secondAttendeeToken));
    expect([200, 201]).toContain(second.status);

    const shrunk = await request(app)
      .put(`/api/events/${id}`)
      .set(auth(organizerToken))
      .send({ capacity: 1 });
    expect(shrunk.status).toBe(409);

    const after = await request(app).get(`/api/events/${id}`).set(auth(organizerToken));
    expect(after.body.data.capacity).toBe(5);
    expect(after.body.data.availableCapacity).toBe(3);

    const allowed = await request(app)
      .put(`/api/events/${id}`)
      .set(auth(organizerToken))
      .send({ capacity: 2 });
    expect(allowed.status).toBe(200);
    expect(allowed.body.data.capacity).toBe(2);
  });
});

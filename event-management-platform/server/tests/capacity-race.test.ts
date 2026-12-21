import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/prisma';

const future = (days: number) => new Date(Date.now() + days * 86400000).toISOString();

let organizerToken = '';
let firstAttendeeToken = '';
let secondAttendeeToken = '';
let eventId = '';

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

const register = async (name: string, email: string, role: 'ORGANIZER' | 'ATTENDEE') => {
  const res = await request(app).post('/api/auth/register').send({ name, email, password: 'password123', role });
  expect(res.status).toBe(201);
  return res.body.data.token as string;
};

const join = (token: string) => request(app).post(`/api/events/${eventId}/register`).set(auth(token));

beforeAll(async () => {
  organizerToken = await register('Capacity Organizer', 'capacity.organizer@test.local', 'ORGANIZER');
  firstAttendeeToken = await register('Capacity First', 'capacity.first@test.local', 'ATTENDEE');
  secondAttendeeToken = await register('Capacity Second', 'capacity.second@test.local', 'ATTENDEE');

  const category = await request(app)
    .post('/api/categories')
    .set(auth(organizerToken))
    .send({ name: 'Capacity', slug: 'capacity', description: 'Seats are limited' });

  const event = await request(app).post('/api/events').set(auth(organizerToken)).send({
    title: 'One Seat Only',
    description: 'An event with a single seat, to see who gets it',
    location: 'Cairo',
    startDate: future(3),
    endDate: future(4),
    capacity: 1,
    categoryId: category.body.data.id,
  });
  expect(event.status).toBe(201);
  eventId = event.body.data.id;

  const published = await request(app).post(`/api/events/${eventId}/publish`).set(auth(organizerToken));
  expect(published.status).toBe(200);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('the last seat', () => {
  it('goes to one of two people registering at the same moment', async () => {
    const answers = await Promise.all([join(firstAttendeeToken), join(secondAttendeeToken)]);

    expect(answers.map((res) => res.status).sort()).toEqual([201, 409]);

    const active = await prisma.registration.count({ where: { eventId, status: 'ACTIVE' } });
    expect(active).toBe(1);
  });
});

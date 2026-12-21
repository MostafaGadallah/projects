import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/database';
import { createAdminAndLogin } from './helpers';

const api = request(app);

let adminToken = '';
let customerToken = '';
let firstDriverId = '';
let secondDriverId = '';
let deliveryId = '';

const register = async (body: Record<string, unknown>) => {
  const res = await api.post('/api/auth/register').send(body);
  expect(res.status).toBe(201);
  return res.body.data as { token: string; user: { id: string } };
};

const assign = (driverId: string) =>
  api
    .post(`/api/admin/deliveries/${deliveryId}/assign`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ driverId });

beforeAll(async () => {
  adminToken = (await createAdminAndLogin('race.admin@example.com', 'password123', 'Race Admin')).token;

  const customer = await register({
    email: 'race.customer@example.com',
    password: 'password123',
    name: 'Race Customer',
    phone: '+15550701',
    role: 'CUSTOMER',
  });
  customerToken = customer.token;

  const first = await register({
    email: 'race.driver.one@example.com',
    password: 'password123',
    name: 'Race Driver One',
    phone: '+15550702',
    role: 'DRIVER',
  });
  firstDriverId = first.user.id;

  const second = await register({
    email: 'race.driver.two@example.com',
    password: 'password123',
    name: 'Race Driver Two',
    phone: '+15550703',
    role: 'DRIVER',
  });
  secondDriverId = second.user.id;

  for (const driverId of [firstDriverId, secondDriverId]) {
    const activated = await api
      .patch(`/api/admin/drivers/${driverId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ active: true, availabilityStatus: 'AVAILABLE', vehicleType: 'Van' });
    expect(activated.status).toBe(200);
  }

  const created = await api.post('/api/deliveries').set('Authorization', `Bearer ${customerToken}`).send({
    pickupAddressText: '10 Race Street, New York, NY',
    deliveryAddressText: '20 Finish Line, Brooklyn, NY',
    recipientName: 'Race Recipient',
    recipientPhone: '+15550704',
    packageDescription: 'One parcel for two drivers',
    packageWeight: 1.5,
    deliveryFee: 15,
  });
  expect(created.status).toBe(201);
  deliveryId = created.body.data.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('two admins assigning the same delivery at once', () => {
  it('gives the delivery to one driver and refuses the other', async () => {
    const answers = await Promise.all([assign(firstDriverId), assign(secondDriverId)]);

    expect(answers.map((res) => res.status).sort()).toEqual([200, 400]);

    const pending = await prisma.deliveryAssignment.count({ where: { deliveryId, status: 'PENDING' } });
    expect(pending).toBe(1);

    const delivery = await prisma.delivery.findUniqueOrThrow({ where: { id: deliveryId } });
    expect([firstDriverId, secondDriverId]).toContain(delivery.driverId);
  });
});

import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/database';
import { createAdminAndLogin } from './helpers';

const api = request(app);

let adminToken: string;
let driverUserId: string;
let driverToken: string;

const register = async (body: Record<string, unknown>) => {
  const res = await api.post('/api/auth/register').send(body);
  expect(res.status).toBe(201);
  return res.body.data as { token: string; user: { id: string } };
};

beforeAll(async () => {
  const admin = await createAdminAndLogin(
    'hardening.admin@example.com',
    'password123',
    'Hardening Admin'
  );
  adminToken = admin.token;

  const driver = await register({
    email: 'hardening.driver@example.com',
    password: 'password123',
    name: 'Hardening Driver',
    phone: '+15550999',
    role: 'DRIVER',
  });
  driverUserId = driver.user.id;
  driverToken = driver.token;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('delivery listing filters', () => {
  it('rejects an unknown status filter instead of answering an empty list', async () => {
    const customer = await register({
      email: 'hardening.customer@example.com',
      password: 'password123',
      name: 'Hardening Customer',
      phone: '+15550998',
      role: 'CUSTOMER',
    });

    const bad = await api
      .get('/api/deliveries?status=BANANA')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(bad.status).toBe(400);

    const good = await api
      .get('/api/deliveries?status=PENDING')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(good.status).toBe(200);
    expect(Array.isArray(good.body.data)).toBe(true);
  });

  it('rejects a non-numeric page', async () => {
    const customer = await register({
      email: 'hardening.customer2@example.com',
      password: 'password123',
      name: 'Hardening Customer Two',
      phone: '+15550997',
      role: 'CUSTOMER',
    });

    const res = await api
      .get('/api/deliveries?page=abc')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(res.status).toBe(400);
  });

  it('caps an oversized page size at 100', async () => {
    const customer = await register({
      email: 'hardening.customer3@example.com',
      password: 'password123',
      name: 'Hardening Customer Three',
      phone: '+15550996',
      role: 'CUSTOMER',
    });

    const res = await api
      .get('/api/deliveries?limit=9999')
      .set('Authorization', `Bearer ${customer.token}`);
    expect(res.status).toBe(200);
    expect(res.body.meta.limit).toBe(100);
  });

  it('rejects an unknown status on the admin delivery list too', async () => {
    const res = await api
      .get('/api/admin/deliveries?status=BANANA')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(400);

    const good = await api
      .get('/api/admin/deliveries?status=PENDING')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(good.status).toBe(200);
  });
});

describe('driver status updates', () => {
  it('refuses a field the endpoint does not own instead of silently ignoring it', async () => {
    const res = await api
      .patch(`/api/admin/drivers/${driverUserId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'BANANA' });
    expect(res.status).toBe(400);
  });

  it('refuses an unknown availability value', async () => {
    const res = await api
      .patch(`/api/admin/drivers/${driverUserId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ availabilityStatus: 'BANANA' });
    expect(res.status).toBe(400);
  });

  it('refuses a non-boolean active flag', async () => {
    const res = await api
      .patch(`/api/admin/drivers/${driverUserId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ active: 'yes please' });
    expect(res.status).toBe(400);
  });

  it('applies a real availability change', async () => {
    const res = await api
      .patch(`/api/admin/drivers/${driverUserId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ availabilityStatus: 'BUSY' });
    expect(res.status).toBe(200);
    expect(res.body.data.availabilityStatus).toBe('BUSY');
  });
});

describe('reassigning a delivery', () => {
  it('refuses to reassign a delivery to the driver who already has it', async () => {
    const customer = await register({
      email: 'hardening.reassign.customer@example.com',
      password: 'password123',
      name: 'Hardening Reassign Customer',
      phone: '+15550993',
      role: 'CUSTOMER',
    });

    const created = await api
      .post('/api/deliveries')
      .set('Authorization', `Bearer ${customer.token}`)
      .send({
        pickupAddressText: '1 Reassign Street',
        deliveryAddressText: '2 Reassign Street',
        recipientName: 'Reassign Recipient',
        recipientPhone: '+15550992',
        packageDescription: 'A parcel',
      });
    expect(created.status).toBe(201);
    const deliveryId = created.body.data.id as string;

    const assigned = await api
      .post(`/api/admin/deliveries/${deliveryId}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ driverId: driverUserId });
    expect(assigned.status).toBe(200);

    const again = await api
      .post(`/api/admin/deliveries/${deliveryId}/reassign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ driverId: driverUserId });
    expect(again.status).toBe(400);

    // One delivery, one count: the second call must not add another.
    const drivers = await api
      .get('/api/admin/drivers')
      .set('Authorization', `Bearer ${adminToken}`);
    const row = (
      drivers.body.data as { id: string; driverProfile: { activeDeliveryCount: number } | null }[]
    ).find((d) => d.id === driverUserId);
    expect(row?.driverProfile?.activeDeliveryCount ?? 0).toBe(1);
  });
});

describe('deactivating a driver', () => {
  it('refuses while the driver still has a delivery in progress', async () => {
    // A driver of its own, so the other tests' deliveries do not count here.
    const driver = await register({
      email: 'hardening.deactivate.driver@example.com',
      password: 'password123',
      name: 'Hardening Deactivate Driver',
      phone: '+15550989',
      role: 'DRIVER',
    });
    const ownDriverId = driver.user.id;

    const customer = await register({
      email: 'hardening.deactivate.customer@example.com',
      password: 'password123',
      name: 'Hardening Deactivate Customer',
      phone: '+15550991',
      role: 'CUSTOMER',
    });

    const created = await api
      .post('/api/deliveries')
      .set('Authorization', `Bearer ${customer.token}`)
      .send({
        pickupAddressText: '1 Deactivate Street',
        deliveryAddressText: '2 Deactivate Street',
        recipientName: 'Deactivate Recipient',
        recipientPhone: '+15550990',
        packageDescription: 'A parcel',
      });
    expect(created.status).toBe(201);
    const deliveryId = created.body.data.id as string;

    const assigned = await api
      .post(`/api/admin/deliveries/${deliveryId}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ driverId: ownDriverId });
    expect(assigned.status).toBe(200);

    const refused = await api
      .patch(`/api/admin/drivers/${ownDriverId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ active: false });
    expect(refused.status).toBe(409);
    expect(refused.body.message).toContain('in progress');

    // Close the delivery (an admin can cancel an assigned one; the customer
    // cannot once it is assigned), and then the driver can be deactivated.
    const cancelled = await api
      .patch(`/api/deliveries/${deliveryId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'CANCELLED' });
    expect(cancelled.status).toBe(200);

    const allowed = await api
      .patch(`/api/admin/drivers/${ownDriverId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ active: false });
    expect(allowed.status).toBe(200);
  });
});

describe('driver tracking checkpoints', () => {
  it('refuses a checkpoint that tries to move the delivery to another status', async () => {
    const customer = await register({
      email: 'hardening.track.customer@example.com',
      password: 'password123',
      name: 'Hardening Tracking Customer',
      phone: '+15550995',
      role: 'CUSTOMER',
    });

    const created = await api
      .post('/api/deliveries')
      .set('Authorization', `Bearer ${customer.token}`)
      .send({
        pickupAddressText: '1 Tracking Street',
        deliveryAddressText: '2 Tracking Street',
        recipientName: 'Tracking Recipient',
        recipientPhone: '+15550994',
        packageDescription: 'A parcel',
      });
    expect(created.status).toBe(201);
    const deliveryId = created.body.data.id as string;

    const assigned = await api
      .post(`/api/admin/deliveries/${deliveryId}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ driverId: driverUserId });
    expect(assigned.status).toBe(200);
    const accepted = await api
      .post(`/api/driver/deliveries/${deliveryId}/accept`)
      .set('Authorization', `Bearer ${driverToken}`);
    expect(accepted.status).toBe(200);

    const current = await api
      .get(`/api/driver/deliveries/${deliveryId}`)
      .set('Authorization', `Bearer ${driverToken}`);
    const statusAfterAccept = current.body.data.status as string;

    const forged = await api
      .post(`/api/driver/deliveries/${deliveryId}/tracking`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ latitude: 40.7, longitude: -74, status: 'DELIVERED' });
    expect(forged.status).toBe(400);

    const after = await api
      .get(`/api/driver/deliveries/${deliveryId}`)
      .set('Authorization', `Bearer ${driverToken}`);
    expect(after.body.data.status).toBe(statusAfterAccept);

    // A checkpoint that repeats the current status is what the driver app sends.
    const honest = await api
      .post(`/api/driver/deliveries/${deliveryId}/tracking`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ latitude: 40.7, longitude: -74, status: statusAfterAccept });
    expect(honest.status).toBe(201);
  });
});

describe('account creation policy', () => {
  it('refuses an administrator account through public signup', async () => {
    const res = await api.post('/api/auth/register').send({
      email: 'sneaky.admin@example.com',
      password: 'password123',
      name: 'Sneaky Admin',
      role: 'ADMIN',
    });

    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).toMatch(/public signup/i);

    const created = await prisma.user.findUnique({ where: { email: 'sneaky.admin@example.com' } });
    expect(created).toBeNull();
  });

  it('creates a driver account through public signup', async () => {
    const driver = await register({
      email: 'policy.driver@example.com',
      password: 'password123',
      name: 'Policy Driver',
      role: 'DRIVER',
    });
    expect(driver.user.id).toEqual(expect.any(String));
  });

  it('lets an administrator create another administrator', async () => {
    const res = await api
      .post('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        email: 'second.admin@example.com',
        password: 'password123',
        name: 'Second Admin',
        role: 'ADMIN',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('ADMIN');
  });

  it('refuses a customer creating accounts', async () => {
    const customer = await register({
      email: 'policy.customer@example.com',
      password: 'password123',
      name: 'Policy Customer',
      role: 'CUSTOMER',
    });

    const res = await api
      .post('/api/admin/users')
      .set('Authorization', `Bearer ${customer.token}`)
      .send({
        email: 'escalated.admin@example.com',
        password: 'password123',
        name: 'Escalated Admin',
        role: 'ADMIN',
      });

    expect(res.status).toBe(403);
  });
});

describe('admin delivery listing pagination', () => {
  it('clamps page and limit instead of trusting digits', async () => {
    const negative = await api
      .get('/api/admin/deliveries?page=0')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(negative.status).toBe(200);
    expect(negative.body.meta.page).toBe(1);

    const huge = await api
      .get('/api/admin/deliveries?limit=100000')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(huge.status).toBe(200);
    expect(huge.body.meta.limit).toBe(100);
    expect(huge.body.data.length).toBeLessThanOrEqual(100);
  });
});

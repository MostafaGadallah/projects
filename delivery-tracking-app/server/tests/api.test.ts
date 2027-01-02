import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/database';
import { createAdminAndLogin } from './helpers';

const api = request(app);

const customer = { email: 'john.customer@example.com', password: 'password123', name: 'John Customer', phone: '+15550101', role: 'CUSTOMER' };
const otherCustomer = { email: 'alice.customer@example.com', password: 'password123', name: 'Alice Customer', role: 'CUSTOMER' };
const driver = { email: 'bob.driver@example.com', password: 'password123', name: 'Bob Driver', phone: '+15550102', role: 'DRIVER' };
const admin = { email: 'root.admin@example.com', password: 'password123', name: 'Admin Boss', role: 'ADMIN' };

let customerToken: string;
let otherCustomerToken: string;
let driverToken: string;
let driverId: string;
let adminToken: string;

let deliveryId: string;
let trackingNumber: string;

afterAll(async () => {
  await prisma.$disconnect();
});

describe('health and authentication', () => {
  it('reports a healthy server', async () => {
    const res = await api.get('/health');
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('healthy');
  });

  it('registers a customer and a driver with a token each', async () => {
    const res = await api.post('/api/auth/register').send(customer);
    expect(res.status).toBe(201);
    expect(res.body.data.user.email).toBe(customer.email);
    expect(res.body.data.user.role).toBe('CUSTOMER');
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user.passwordHash).toBeUndefined();
    customerToken = res.body.data.token;

    const other = await api.post('/api/auth/register').send(otherCustomer);
    expect(other.status).toBe(201);
    otherCustomerToken = other.body.data.token;

    const drv = await api.post('/api/auth/register').send(driver);
    expect(drv.status).toBe(201);
    expect(drv.body.data.user.role).toBe('DRIVER');
    driverToken = drv.body.data.token;
    driverId = drv.body.data.user.id;

  });

  it('creates an administrator outside public signup and refuses one through it', async () => {
    const refused = await api.post('/api/auth/register').send(admin);
    expect(refused.status).toBe(400);

    const created = await createAdminAndLogin(admin.email, admin.password, admin.name);
    expect(created.user.role).toBe('ADMIN');
    adminToken = created.token;
  });

  it('refuses a second registration on the same email', async () => {
    const res = await api.post('/api/auth/register').send(customer);
    expect(res.status).toBe(409);
  });

  it('logs in with the right password and rejects the wrong one', async () => {
    const ok = await api.post('/api/auth/login').send({ email: customer.email, password: customer.password });
    expect(ok.status).toBe(200);
    expect(ok.body.data.token).toEqual(expect.any(String));

    const bad = await api.post('/api/auth/login').send({ email: customer.email, password: 'not-the-password' });
    expect(bad.status).toBe(401);
  });

  it('returns the caller from /me and 401 without a token', async () => {
    const me = await api.get('/api/auth/me').set('Authorization', `Bearer ${customerToken}`);
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe(customer.email);

    const anonymous = await api.get('/api/auth/me');
    expect(anonymous.status).toBe(401);
  });
});

describe('customer deliveries', () => {
  it('creates a delivery in PENDING with a generated tracking number', async () => {
    const res = await api
      .post('/api/deliveries')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        pickupAddressText: '123 Main St, New York, NY',
        deliveryAddressText: '456 Market St, Brooklyn, NY',
        recipientName: 'Jane Smith',
        recipientPhone: '+15559999',
        packageDescription: 'Box of fragile electronics',
        packageWeight: 2.5,
        deliveryFee: 20,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('PENDING');
    expect(res.body.data.trackingNumber).toMatch(/^DEL-\d{4}-[A-Z0-9]{6}$/);
    deliveryId = res.body.data.id;
    trackingNumber = res.body.data.trackingNumber;
  });

  it('lists only the deliveries of the caller', async () => {
    const mine = await api.get('/api/deliveries').set('Authorization', `Bearer ${customerToken}`);
    expect(mine.status).toBe(200);
    expect(mine.body.data).toHaveLength(1);
    expect(mine.body.data[0].id).toBe(deliveryId);

    const theirs = await api.get('/api/deliveries').set('Authorization', `Bearer ${otherCustomerToken}`);
    expect(theirs.status).toBe(200);
    expect(theirs.body.data).toHaveLength(0);
  });

  it('blocks another customer from reading the delivery', async () => {
    const res = await api.get(`/api/deliveries/${deliveryId}`).set('Authorization', `Bearer ${otherCustomerToken}`);
    expect(res.status).toBe(403);
  });

  it('rejects an unauthenticated delivery request', async () => {
    const res = await api.get('/api/deliveries');
    expect(res.status).toBe(401);
  });

  it('keeps a fee of zero and defaults only an absent one', async () => {
    const base = {
      pickupAddressText: '1 Fee Street, New York, NY',
      deliveryAddressText: '2 Fee Street, Brooklyn, NY',
      recipientName: 'Fee Tester',
      recipientPhone: '+15550001',
      packageDescription: 'A parcel with a fee question',
    };

    const free = await api
      .post('/api/deliveries')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ ...base, deliveryFee: 0 });
    expect(free.status).toBe(201);
    expect(Number(free.body.data.deliveryFee)).toBe(0);

    const defaulted = await api
      .post('/api/deliveries')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(base);
    expect(defaulted.status).toBe(201);
    expect(Number(defaulted.body.data.deliveryFee)).toBe(15);

    // The admin statistics below count every delivery, so these two go away again.
    await prisma.delivery.deleteMany({ where: { id: { in: [free.body.data.id, defaulted.body.data.id] } } });
  });
});

describe('delivery status state machine', () => {
  it('refuses a jump from PENDING straight to DELIVERED', async () => {
    const res = await api
      .patch(`/api/deliveries/${deliveryId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'DELIVERED' });
    expect(res.status).toBe(400);
  });

  it('moves PENDING to CONFIRMED and records it in the history', async () => {
    const res = await api
      .patch(`/api/deliveries/${deliveryId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'CONFIRMED', note: 'Order confirmed by dispatch' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('CONFIRMED');

    const detail = await api.get(`/api/deliveries/${deliveryId}`).set('Authorization', `Bearer ${customerToken}`);
    const statuses = detail.body.data.statusHistory.map((h: any) => h.newStatus);
    expect(statuses).toEqual(expect.arrayContaining(['PENDING', 'CONFIRMED']));
    const confirmed = detail.body.data.statusHistory.find((h: any) => h.newStatus === 'CONFIRMED');
    expect(confirmed.note).toBe('Order confirmed by dispatch');
  });
});

describe('driver assignment and the driver workflow', () => {
  it('lets an admin activate the driver with a vehicle', async () => {
    const res = await api
      .patch(`/api/admin/drivers/${driverId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ active: true, availabilityStatus: 'AVAILABLE', vehicleType: 'Van' });
    expect(res.status).toBe(200);
  });

  it('assigns the driver and moves the delivery to ASSIGNED', async () => {
    const res = await api
      .post(`/api/admin/deliveries/${deliveryId}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ driverId, note: 'Assigned to Bob Driver' });
    expect(res.status).toBe(200);
    expect(res.body.data.delivery.status).toBe('ASSIGNED');
    expect(res.body.data.delivery.driverId).toBe(driverId);
  });

  it('lets the assigned driver accept the job', async () => {
    const res = await api.post(`/api/driver/deliveries/${deliveryId}/accept`).set('Authorization', `Bearer ${driverToken}`);
    expect(res.status).toBe(200);
  });

  it('walks the driver through pickup and transit', async () => {
    const pickup = await api
      .patch(`/api/driver/deliveries/${deliveryId}/status`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ status: 'PICKED_UP', note: 'Collected from the warehouse' });
    expect(pickup.status).toBe(200);
    expect(pickup.body.data.status).toBe('PICKED_UP');

    const transit = await api
      .patch(`/api/driver/deliveries/${deliveryId}/status`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ status: 'IN_TRANSIT' });
    expect(transit.status).toBe(200);
    expect(transit.body.data.status).toBe('IN_TRANSIT');
  });

  it('records a GPS checkpoint from the driver', async () => {
    const res = await api
      .post(`/api/driver/deliveries/${deliveryId}/tracking`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ latitude: 40.7128, longitude: -74.006, status: 'IN_TRANSIT', note: 'Crossed the Manhattan Bridge' });
    expect(res.status).toBe(201);
    expect(res.body.data.latitude).toBeCloseTo(40.7128, 4);
    expect(res.body.data.longitude).toBeCloseTo(-74.006, 4);
  });

  it('completes the delivery and stamps the delivered time', async () => {
    const outForDelivery = await api
      .patch(`/api/driver/deliveries/${deliveryId}/status`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ status: 'OUT_FOR_DELIVERY' });
    expect(outForDelivery.status).toBe(200);

    const delivered = await api
      .patch(`/api/driver/deliveries/${deliveryId}/status`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ status: 'DELIVERED', note: 'Handed to the recipient' });
    expect(delivered.status).toBe(200);
    expect(delivered.body.data.status).toBe('DELIVERED');
    expect(delivered.body.data.actualDeliveredTime).toBeTruthy();
  });
});

describe('public tracking lookup', () => {
  it('returns the timeline, the last known location and no private fields', async () => {
    const res = await api.get(`/api/tracking/${trackingNumber}`);
    expect(res.status).toBe(200);
    expect(res.body.data.trackingNumber).toBe(trackingNumber);
    expect(res.body.data.currentStatus).toBe('DELIVERED');
    expect(res.body.data.timeline.length).toBeGreaterThanOrEqual(5);
    expect(res.body.data.latestLocation.latitude).toBeCloseTo(40.7128, 4);
    expect(res.body.data.passwordHash).toBeUndefined();
    expect(res.body.data.recipientPhone).toBeUndefined();
  });

  it('answers 404 for an unknown tracking number', async () => {
    const res = await api.get('/api/tracking/DEL-2026-ZZZZZZ');
    expect(res.status).toBe(404);
  });
});

describe('cancellation', () => {
  it('cancels a PENDING delivery for its owner', async () => {
    const created = await api
      .post('/api/deliveries')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        pickupAddressText: '789 Broadway, New York, NY',
        deliveryAddressText: '321 5th Ave, New York, NY',
        recipientName: 'Bob White',
        recipientPhone: '+15558888',
        packageDescription: 'Envelope',
      });
    expect(created.status).toBe(201);

    const res = await api
      .post(`/api/deliveries/${created.body.data.id}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ note: 'Changed my mind' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('CANCELLED');
  });

  it('refuses to cancel a delivery that is already delivered', async () => {
    const res = await api
      .post(`/api/deliveries/${deliveryId}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ note: 'Too late' });
    expect(res.status).toBe(400);
  });
});

describe('admin statistics', () => {
  it('counts the deliveries and the completed ones', async () => {
    // The suites share one database, so the count is read as a difference
    // instead of an absolute: another file's deliveries are not this test's
    // business, and counting them made the assertion depend on the order the
    // files happened to run in.
    const before = await api.get('/api/admin/stats').set('Authorization', `Bearer ${adminToken}`);
    expect(before.status).toBe(200);

    const created = await api
      .post('/api/deliveries')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        pickupAddressText: '77 Counting Street, New York, NY',
        deliveryAddressText: '88 Tally Avenue, Brooklyn, NY',
        recipientName: 'Count Recipient',
        recipientPhone: '+15550901',
        packageDescription: 'One more parcel',
      });
    expect(created.status).toBe(201);

    const after = await api.get('/api/admin/stats').set('Authorization', `Bearer ${adminToken}`);
    expect(after.status).toBe(200);
    expect(after.body.data.totalDeliveries).toBe(before.body.data.totalDeliveries + 1);
    expect(after.body.data.deliveredCount).toBe(before.body.data.deliveredCount);
    expect(after.body.data.deliveredCount).toBeGreaterThanOrEqual(1);
  });

  it('blocks a customer from the admin dashboard', async () => {
    const res = await api.get('/api/admin/stats').set('Authorization', `Bearer ${customerToken}`);
    expect(res.status).toBe(403);
  });
});

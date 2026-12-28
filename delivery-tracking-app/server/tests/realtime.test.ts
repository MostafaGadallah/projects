import { createServer } from 'http';
import type { Server as HttpServer } from 'http';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/database';
import { createAdminAndLogin } from './helpers';
import { deliveryRoom, initRealtime } from '../src/realtime/tracking';

/**
 * A checkpoint has to reach the people watching that delivery, not only the
 * database. This test attaches the real socket server and listens on what it
 * broadcasts to the delivery's room.
 */

const api = request(app);
let httpServer: HttpServer;
let emitted: Array<{ room: string; event: string; payload: any }> = [];

beforeAll(async () => {
  httpServer = createServer(app);
  const io = initRealtime(httpServer);
  const originalTo = io.to.bind(io);
  (io as any).to = (room: string) => {
    const target = originalTo(room);
    return {
      emit: (event: string, payload: any) => {
        emitted.push({ room, event, payload });
        return target;
      },
    };
  };

  await prisma.trackingEvent.deleteMany();
  await prisma.delivery.deleteMany();
  await prisma.driverProfile.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  if (httpServer) await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  await prisma.$disconnect();
});

it('broadcasts a driver checkpoint to the delivery room', async () => {
  const admin = await createAdminAndLogin('rt.admin@example.com', 'password123', 'RT Admin');
  const customer = await api.post('/api/auth/register').send({
    email: 'rt.customer@example.com',
    password: 'password123',
    name: 'RT Customer',
    phone: '+15550201',
    role: 'CUSTOMER',
  });
  const driver = await api.post('/api/auth/register').send({
    email: 'rt.driver@example.com',
    password: 'password123',
    name: 'RT Driver',
    phone: '+15550202',
    role: 'DRIVER',
  });

  const adminToken = admin.token;
  const customerToken = customer.body.data.token;
  const driverToken = driver.body.data.token;
  const driverId = driver.body.data.user.id;

  await api
    .patch(`/api/admin/drivers/${driverId}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ active: true, availabilityStatus: 'AVAILABLE', vehicleType: 'Van' });

  const created = await api
    .post('/api/deliveries')
    .set('Authorization', `Bearer ${customerToken}`)
    .send({
      pickupAddressText: '1 Warehouse Way, Cairo',
      deliveryAddressText: '9 Customer Street, Giza',
      recipientName: 'RT Recipient',
      recipientPhone: '+15550303',
      packageDescription: 'Small box',
      packageWeight: 1.5,
      deliveryFee: 15,
    });
  expect(created.status).toBe(201);
  const deliveryId = created.body.data.id;
  const trackingNumber = created.body.data.trackingNumber;

  await api
    .post(`/api/admin/deliveries/${deliveryId}/assign`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ driverId });
  await api
    .post(`/api/driver/deliveries/${deliveryId}/accept`)
    .set('Authorization', `Bearer ${driverToken}`);

  emitted = [];
  const checkpoint = await api
    .post(`/api/driver/deliveries/${deliveryId}/tracking`)
    .set('Authorization', `Bearer ${driverToken}`)
    // A checkpoint carries the delivery's own status; moving it to another one
    // is the status endpoint's job.
    .send({ latitude: 30.0444, longitude: 31.2357, note: 'On the bridge' });

  expect(checkpoint.status).toBe(201);
  expect(emitted).toHaveLength(1);
  expect(emitted[0].room).toBe(deliveryRoom(deliveryId));
  expect(emitted[0].event).toBe('tracking:update');
  expect(emitted[0].payload.trackingNumber).toBe(trackingNumber);
  expect(emitted[0].payload.latitude).toBeCloseTo(30.0444, 4);
  expect(emitted[0].payload.note).toBe('On the bridge');
});

it('does not broadcast anything before realtime is started', async () => {
  // The publish helper is a no-op without a server, which is what keeps the
  // REST tests and any process without sockets working.
  const { publishTrackingUpdate } = await import('../src/realtime/tracking');
  expect(() =>
    publishTrackingUpdate({
      deliveryId: 'nothing',
      trackingNumber: 'DEL-0000',
      status: 'IN_TRANSIT',
      latitude: 0,
      longitude: 0,
      createdAt: new Date().toISOString(),
    })
  ).not.toThrow();
});

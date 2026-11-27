import assert from 'node:assert';
import supertest from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/database';

const request = supertest(app);

async function runTests() {
  console.log('🧪 Running Delivery Tracking Backend Integration Test Suite...\n');

  try {
    // 0. Reset Database
    await prisma.activityLog.deleteMany();
    await prisma.trackingEvent.deleteMany();
    await prisma.deliveryAssignment.deleteMany();
    await prisma.deliveryStatusHistory.deleteMany();
    await prisma.delivery.deleteMany();
    await prisma.driverProfile.deleteMany();
    await prisma.address.deleteMany();
    await prisma.user.deleteMany();

    // 1. Authentication - Register Customer, Driver, and Admin
    console.log('1️⃣ Testing Auth - Registration...');
    const resCust = await request.post('/api/auth/register').send({
      email: 'customer1@example.com',
      password: 'password123',
      name: 'John Customer',
      phone: '+15550101',
      role: 'CUSTOMER',
    });
    assert.strictEqual(resCust.status, 201, 'Customer registration should return 201');
    assert.ok(resCust.body.data.token, 'Token should be returned');
    const customerToken = resCust.body.data.token;
    const customerId = resCust.body.data.user.id;

    const resCust2 = await request.post('/api/auth/register').send({
      email: 'customer2@example.com',
      password: 'password123',
      name: 'Alice Customer',
      role: 'CUSTOMER',
    });
    assert.strictEqual(resCust2.status, 201);
    const customer2Token = resCust2.body.data.token;

    const resDriver = await request.post('/api/auth/register').send({
      email: 'driver1@example.com',
      password: 'password123',
      name: 'Bob Driver',
      phone: '+15550102',
      role: 'DRIVER',
    });
    assert.strictEqual(resDriver.status, 201);
    const driverToken = resDriver.body.data.token;
    const driverId = resDriver.body.data.user.id;

    const resAdmin = await request.post('/api/auth/register').send({
      email: 'admin@example.com',
      password: 'password123',
      name: 'Admin Boss',
      role: 'ADMIN',
    });
    assert.strictEqual(resAdmin.status, 201);
    const adminToken = resAdmin.body.data.token;

    console.log('  ✅ Registration successful for all roles');

    // 2. Authentication - Login & /me
    console.log('2️⃣ Testing Auth - Login & /me...');
    const loginRes = await request.post('/api/auth/login').send({
      email: 'customer1@example.com',
      password: 'password123',
    });
    assert.strictEqual(loginRes.status, 200);
    assert.ok(loginRes.body.data.token);

    const badLogin = await request.post('/api/auth/login').send({
      email: 'customer1@example.com',
      password: 'wrongpassword',
    });
    assert.strictEqual(badLogin.status, 401, 'Invalid password should return 401');

    const meRes = await request
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.strictEqual(meRes.status, 200);
    assert.strictEqual(meRes.body.data.email, 'customer1@example.com');
    console.log('  ✅ Login & /me verification passed');

    // 3. Customer Delivery Creation
    console.log('3️⃣ Testing Customer Delivery Creation...');
    const delRes = await request
      .post('/api/deliveries')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        pickupAddressText: '123 Main St, New York, NY',
        deliveryAddressText: '456 Market St, Brooklyn, NY',
        recipientName: 'Jane Smith',
        recipientPhone: '+15559999',
        packageDescription: 'Box of fragile electronics',
        packageWeight: 2.5,
        deliveryFee: 20.0,
      });

    assert.strictEqual(delRes.status, 201);
    assert.ok(delRes.body.data.trackingNumber.startsWith('DEL-2026-'));
    assert.strictEqual(delRes.body.data.status, 'PENDING');
    const deliveryId = delRes.body.data.id;
    const trackingNumber = delRes.body.data.trackingNumber;

    const listRes = await request
      .get('/api/deliveries')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.strictEqual(listRes.status, 200);
    assert.strictEqual(listRes.body.data.length, 1);

    const getRes = await request
      .get(`/api/deliveries/${deliveryId}`)
      .set('Authorization', `Bearer ${customerToken}`);
    assert.strictEqual(getRes.status, 200);
    assert.strictEqual(getRes.body.data.trackingNumber, trackingNumber);
    console.log(`  ✅ Delivery created: ${trackingNumber}`);

    // 4. Isolation & Security Check
    console.log('4️⃣ Testing Isolation & Cross-User Security...');
    const forbiddenRes = await request
      .get(`/api/deliveries/${deliveryId}`)
      .set('Authorization', `Bearer ${customer2Token}`);
    assert.strictEqual(forbiddenRes.status, 403, 'Cross-user access must return 403');
    console.log('  ✅ Cross-tenant security check passed');

    // 5. Delivery Status Workflow State Machine
    console.log('5️⃣ Testing Controlled State Machine...');
    const badStatusRes = await request
      .patch(`/api/deliveries/${deliveryId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'DELIVERED' });
    assert.strictEqual(badStatusRes.status, 400, 'Invalid status transition must return 400');

    const confirmRes = await request
      .patch(`/api/deliveries/${deliveryId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'CONFIRMED', note: 'Order confirmed by system' });
    assert.strictEqual(confirmRes.status, 200);
    assert.strictEqual(confirmRes.body.data.status, 'CONFIRMED');
    console.log('  ✅ Invalid status change blocked & valid PENDING -> CONFIRMED passed');

    // 6. Driver Management & Admin Driver Assignment
    console.log('6️⃣ Testing Admin Driver Management & Assignment...');
    await request
      .patch(`/api/admin/drivers/${driverId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ active: true, availabilityStatus: 'AVAILABLE', vehicleType: 'Van' });

    const assignRes = await request
      .post(`/api/admin/deliveries/${deliveryId}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ driverId, note: 'Assigned to Bob Driver' });
    assert.strictEqual(assignRes.status, 200);
    assert.strictEqual(assignRes.body.data.delivery.status, 'ASSIGNED');
    assert.strictEqual(assignRes.body.data.delivery.driverId, driverId);
    console.log('  ✅ Driver assigned successfully');

    // 7. Driver Operations - Accept Assignment & Progressive Status Changes
    console.log('7️⃣ Testing Driver Operations & GPS Tracking...');
    const acceptRes = await request
      .post(`/api/driver/deliveries/${deliveryId}/accept`)
      .set('Authorization', `Bearer ${driverToken}`);
    assert.strictEqual(acceptRes.status, 200);

    const pickupRes = await request
      .patch(`/api/driver/deliveries/${deliveryId}/status`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ status: 'PICKED_UP', note: 'Package picked up from warehouse' });
    assert.strictEqual(pickupRes.status, 200);

    const transitRes = await request
      .patch(`/api/driver/deliveries/${deliveryId}/status`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ status: 'IN_TRANSIT' });
    assert.strictEqual(transitRes.status, 200);

    const gpsRes = await request
      .post(`/api/driver/deliveries/${deliveryId}/tracking`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({
        latitude: 40.7128,
        longitude: -74.006,
        status: 'IN_TRANSIT',
        note: 'Passed Manhattan Bridge',
      });
    assert.strictEqual(gpsRes.status, 201);
    assert.strictEqual(gpsRes.body.data.latitude, 40.7128);

    await request
      .patch(`/api/driver/deliveries/${deliveryId}/status`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ status: 'OUT_FOR_DELIVERY' });

    const deliveredRes = await request
      .patch(`/api/driver/deliveries/${deliveryId}/status`)
      .set('Authorization', `Bearer ${driverToken}`)
      .send({ status: 'DELIVERED', note: 'Delivered in person' });
    assert.strictEqual(deliveredRes.status, 200);
    assert.strictEqual(deliveredRes.body.data.status, 'DELIVERED');
    assert.ok(deliveredRes.body.data.actualDeliveredTime);
    console.log('  ✅ Driver progressive status update & tracking submission passed');

    // 8. Public Tracking Lookup & Data Sanitization
    console.log('8️⃣ Testing Public Tracking Lookup & Data Privacy...');
    const trackRes = await request.get(`/api/tracking/${trackingNumber}`);
    assert.strictEqual(trackRes.status, 200);
    assert.strictEqual(trackRes.body.data.trackingNumber, trackingNumber);
    assert.strictEqual(trackRes.body.data.currentStatus, 'DELIVERED');
    assert.ok(trackRes.body.data.timeline.length >= 5);
    assert.strictEqual(trackRes.body.data.latestLocation.latitude, 40.7128);
    assert.strictEqual(trackRes.body.data.passwordHash, undefined);
    console.log('  ✅ Public tracking lookup & privacy sanitization verified');

    // 9. Cancellation Flow
    console.log('9️⃣ Testing Delivery Cancellation...');
    const cancelDelRes = await request
      .post('/api/deliveries')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        pickupAddressText: '789 Broadway, NY',
        deliveryAddressText: '321 5th Ave, NY',
        recipientName: 'Bob White',
        recipientPhone: '+15558888',
        packageDescription: 'Envelope',
      });
    const del2Id = cancelDelRes.body.data.id;

    const cancelRes = await request
      .post(`/api/deliveries/${del2Id}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ note: 'Changed my mind' });
    assert.strictEqual(cancelRes.status, 200);
    assert.strictEqual(cancelRes.body.data.status, 'CANCELLED');
    console.log('  ✅ Cancellation flow verified');

    // 10. Admin Platform Statistics
    console.log('🔟 Testing Admin Stats Endpoint...');
    const statsRes = await request
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.strictEqual(statsRes.status, 200);
    assert.strictEqual(statsRes.body.data.totalDeliveries, 2);
    assert.strictEqual(statsRes.body.data.deliveredCount, 1);
    console.log('  ✅ Admin platform stats verified');

    console.log('\n🎉 ALL 10 INTEGRATION VERIFICATION TESTS PASSED SUCCESSFULLY! 🚀\n');
  } catch (err) {
    console.error('\n❌ VERIFICATION TEST FAILED:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
    process.exit(0);
  }
}

runTests();

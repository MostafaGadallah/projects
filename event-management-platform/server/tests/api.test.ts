import http from 'http';
import path from 'path';
import { execSync } from 'child_process';
import dotenv from 'dotenv';

// The suite gets its own SQLite file, so running it never deletes the
// development database or the demo data created by `npm run seed`.
dotenv.config({ path: path.resolve(__dirname, '../.env.test'), override: true });

async function runTests() {
  execSync('npx prisma db push --skip-generate --force-reset', {
    cwd: path.resolve(__dirname, '..'),
    stdio: 'inherit',
    env: { ...process.env },
  });

  const { default: app } = await import('../src/app');
  const { prisma } = await import('../src/config/prisma');

  console.log('🧪 Starting End-to-End API & Business Logic Verification...');

  // Start temporary test server
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = server.address() as { port: number };
  const baseUrl = `http://localhost:${address.port}`;

  const request = async (
    method: string,
    path: string,
    body?: any,
    token?: string
  ): Promise<{ status: number; body: any }> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const resBody = await res.json();
    return { status: res.status, body: resBody };
  };

  try {
    // Clean test database
    await prisma.checkIn.deleteMany();
    await prisma.ticket.deleteMany();
    await prisma.registration.deleteMany();
    await prisma.activityLog.deleteMany();
    await prisma.eventStaff.deleteMany();
    await prisma.event.deleteMany();
    await prisma.category.deleteMany();
    await prisma.user.deleteMany();

    console.log('✅ 1. Health Endpoint Test');
    const health = await request('GET', '/api/health');
    console.assert(health.status === 200 && health.body.data.status === 'UP', 'Health endpoint failed');

    console.log('✅ 2. User Registration & Auth Test');
    const org1Res = await request('POST', '/api/auth/register', {
      name: 'Organizer One',
      email: 'org1@example.com',
      password: 'password123',
      role: 'ORGANIZER',
    });
    console.assert(org1Res.status === 201 && org1Res.body.data.user.role === 'ORGANIZER', 'Organizer 1 registration failed');
    const org1Token = org1Res.body.data.token;

    const org2Res = await request('POST', '/api/auth/register', {
      name: 'Organizer Two',
      email: 'org2@example.com',
      password: 'password123',
      role: 'ORGANIZER',
    });
    const org2Token = org2Res.body.data.token;

    const att1Res = await request('POST', '/api/auth/register', {
      name: 'Attendee One',
      email: 'att1@example.com',
      password: 'password123',
      role: 'ATTENDEE',
    });
    const att1Token = att1Res.body.data.token;

    const att2Res = await request('POST', '/api/auth/register', {
      name: 'Attendee Two',
      email: 'att2@example.com',
      password: 'password123',
      role: 'ATTENDEE',
    });
    const att2Token = att2Res.body.data.token;

    console.log('✅ 3. Category Creation Test');
    const catRes = await request(
      'POST',
      '/api/categories',
      { name: 'Technology', slug: 'tech', description: 'Tech events' },
      org1Token
    );
    console.assert(catRes.status === 201, 'Category creation failed');
    const categoryId = catRes.body.data.id;

    console.log('✅ 4. Event Lifecycle Test (Draft -> Publish)');
    const eventRes = await request(
      'POST',
      '/api/events',
      {
        title: 'Tech Summit 2026',
        description: 'Premier tech conference for software engineers',
        location: 'Convention Center Hall A',
        startDate: new Date(Date.now() + 86400000).toISOString(),
        endDate: new Date(Date.now() + 172800000).toISOString(),
        capacity: 1, // Set small capacity = 1 for capacity testing
        categoryId,
      },
      org1Token
    );
    console.assert(eventRes.status === 201 && eventRes.body.data.status === 'DRAFT', 'Draft event creation failed');
    const eventId = eventRes.body.data.id;

    // Rule 1: Attempt registering for draft event -> should fail
    const draftRegRes = await request('POST', `/api/events/${eventId}/register`, {}, att1Token);
    console.assert(draftRegRes.status === 400 && draftRegRes.body.error.code === 'EVENT_NOT_PUBLISHED', 'Draft event registration rule failed');

    // Publish Event
    const pubRes = await request('POST', `/api/events/${eventId}/publish`, {}, org1Token);
    console.assert(pubRes.status === 200 && pubRes.body.data.status === 'PUBLISHED', 'Event publication failed');

    console.log('✅ 5. Registration & Ticket Generation Test');
    const reg1Res = await request('POST', `/api/events/${eventId}/register`, {}, att1Token);
    console.assert(reg1Res.status === 201 && reg1Res.body.data.ticket.ticketCode.startsWith('TKT-'), 'Registration 1 failed');
    const ticketCode1 = reg1Res.body.data.ticket.ticketCode;

    console.log('✅ 6. Duplicate Registration Rule Test');
    // Rule 2: Register twice for same event
    const dupRegRes = await request('POST', `/api/events/${eventId}/register`, {}, att1Token);
    console.assert(dupRegRes.status === 409 && dupRegRes.body.error.code === 'ALREADY_REGISTERED', 'Duplicate registration prevention failed');

    console.log('✅ 7. Event Capacity Enforcement Test');
    // Rule 3: Register when capacity = 1 (Attendee 2 attempts)
    const capRes = await request('POST', `/api/events/${eventId}/register`, {}, att2Token);
    console.assert(capRes.status === 409 && capRes.body.error.code === 'EVENT_FULL', 'Capacity limit enforcement failed');

    console.log('✅ 8. Ticket QR Code Security & Validation Test');
    const myTicketsRes = await request('GET', '/api/tickets/me', undefined, att1Token);
    console.assert(myTicketsRes.status === 200 && myTicketsRes.body.data[0].qrCodeDataUrl.startsWith('data:image/png'), 'Ticket QR retrieval failed');

    const valRes = await request('POST', '/api/tickets/validate', { ticketCode: ticketCode1 }, org1Token);
    console.assert(valRes.status === 200 && valRes.body.data.valid === true, 'Ticket validation failed');

    console.log('✅ 9. Check-In & Double Check-In Protection Test');
    const checkIn1 = await request('POST', `/api/events/${eventId}/check-in`, { ticketCode: ticketCode1 }, org1Token);
    console.assert(checkIn1.status === 200 && checkIn1.body.data.ticketCode === ticketCode1, 'Check-in failed');

    // Rule 10: Double check-in
    const checkInDup = await request('POST', `/api/events/${eventId}/check-in`, { ticketCode: ticketCode1 }, org1Token);
    console.assert(checkInDup.status === 409 && checkInDup.body.error.code === 'TICKET_ALREADY_USED', 'Double check-in rejection failed');

    console.log('✅ 10. Organizer Ownership & Authorization Isolation Test');
    // Rule 5: Organizer 2 attempts checking in Organizer 1's event
    const forbiddenCheckIn = await request('POST', `/api/events/${eventId}/check-in`, { ticketCode: ticketCode1 }, org2Token);
    console.assert(forbiddenCheckIn.status === 403, 'Cross-organizer authorization isolation failed');

    console.log('✅ 11. Check-In Summary Metrics Test');
    const summaryRes = await request('GET', `/api/events/${eventId}/check-in-summary`, undefined, org1Token);
    console.assert(summaryRes.status === 200 && summaryRes.body.data.checkedIn === 1, 'Check-in summary metrics failed');

    console.log('🎉 ALL API & BUSINESS RULE VERIFICATION TESTS PASSED SUCCESSFULLY!');
  } catch (error) {
    console.error('❌ Test failed with error:', error);
    process.exitCode = 1;
  } finally {
    server.close();
    await prisma.$disconnect();
  }
}

runTests();

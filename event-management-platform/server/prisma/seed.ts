import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

import dotenv from 'dotenv';

// `npm run seed` has to work on a fresh clone with no .env, so it takes the same
// local SQLite fallback as the dev server before the client is created.
dotenv.config();
if (!process.env.DATABASE_URL && process.env.NODE_ENV !== 'production') {
  process.env.DATABASE_URL = 'file:./dev.db';
}

const prisma = new PrismaClient();

const PASSWORD = 'Password123!';
const ticketCode = () => `TKT-${crypto.randomBytes(16).toString('hex')}`;
const daysFromNow = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};

async function main() {
  console.log('Seeding the event platform...');

  await prisma.checkIn.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.registration.deleteMany();
  await prisma.eventStaff.deleteMany();
  await prisma.activityLog.deleteMany();
  await prisma.event.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  const [admin, layla, omar, nour, hassan] = await Promise.all([
    prisma.user.create({ data: { name: 'Platform Admin', email: 'admin@events.local', passwordHash, role: 'ADMIN' } }),
    prisma.user.create({ data: { name: 'Layla Mansour', email: 'layla@events.local', passwordHash, role: 'ORGANIZER' } }),
    prisma.user.create({ data: { name: 'Omar Selim', email: 'omar@events.local', passwordHash, role: 'ORGANIZER' } }),
    prisma.user.create({ data: { name: 'Nour Adel', email: 'nour@events.local', passwordHash, role: 'ATTENDEE' } }),
    prisma.user.create({ data: { name: 'Hassan Fathy', email: 'hassan@events.local', passwordHash, role: 'ATTENDEE' } }),
  ]);

  const categories = await Promise.all(
    [
      { name: 'Technology', slug: 'technology', description: 'Engineering talks, summits and hands-on workshops.' },
      { name: 'Business', slug: 'business', description: 'Founders, funding and go-to-market sessions.' },
      { name: 'Design', slug: 'design', description: 'Product, interface and brand design meetups.' },
      { name: 'Music', slug: 'music', description: 'Concerts and listening evenings.' },
      { name: 'Health', slug: 'health', description: 'Sport, wellbeing and community challenges.' },
    ].map((category) => prisma.category.create({ data: category }))
  );
  const bySlug = new Map(categories.map((category) => [category.slug, category]));

  const techSummit = await prisma.event.create({
    data: {
      title: 'Cairo Tech Summit 2027',
      description:
        'Two days of backend, platform and infrastructure talks from teams shipping in Egypt and the region. Includes hands-on workshops on API design, observability and database performance.',
      location: 'Cairo International Convention Centre, Nasr City',
      startDate: daysFromNow(95),
      endDate: daysFromNow(96),
      capacity: 300,
      status: 'PUBLISHED',
      organizerId: layla.id,
      categoryId: bySlug.get('technology')!.id,
    },
  });

  const designMeetup = await prisma.event.create({
    data: {
      title: 'Product Design Meetup #12',
      description:
        'An evening of critiques and case studies from three product teams, followed by an open portfolio review.',
      location: 'Grange Hall, Downtown Cairo',
      startDate: daysFromNow(45),
      endDate: daysFromNow(45),
      capacity: 80,
      status: 'PUBLISHED',
      organizerId: layla.id,
      categoryId: bySlug.get('design')!.id,
    },
  });

  const pitchNight = await prisma.event.create({
    data: {
      title: 'Startup Pitch Night',
      description: 'Six early-stage teams pitch to a panel of operators and investors. Networking afterwards.',
      location: 'The Greek Campus, Tahrir Square',
      startDate: daysFromNow(60),
      endDate: daysFromNow(60),
      capacity: 150,
      status: 'PUBLISHED',
      organizerId: omar.id,
      categoryId: bySlug.get('business')!.id,
    },
  });

  const runningClub = await prisma.event.create({
    data: {
      title: 'Community Running Club 10K',
      description: 'A paced 10K around the park with three pace groups, water stations and a finish-line breakfast.',
      location: 'Al-Azhar Park, Cairo',
      startDate: daysFromNow(21),
      endDate: daysFromNow(21),
      capacity: 200,
      status: 'PUBLISHED',
      organizerId: omar.id,
      categoryId: bySlug.get('health')!.id,
    },
  });

  const workshop = await prisma.event.create({
    data: {
      title: 'Frontend Performance Workshop',
      description: 'Hands-on profiling, bundle budgets and render-path fixes on a real application.',
      location: 'Online',
      startDate: daysFromNow(120),
      endDate: daysFromNow(120),
      capacity: 40,
      status: 'DRAFT',
      organizerId: layla.id,
      categoryId: bySlug.get('technology')!.id,
    },
  });

  const jazzEvening = await prisma.event.create({
    data: {
      title: 'Autumn Jazz Evening',
      description: 'A quintet playing two sets of standards and original compositions.',
      location: 'Cairo Opera House, Zamalek',
      startDate: daysFromNow(-18),
      endDate: daysFromNow(-18),
      capacity: 120,
      status: 'COMPLETED',
      organizerId: omar.id,
      categoryId: bySlug.get('music')!.id,
    },
  });

  const cancelled = await prisma.event.create({
    data: {
      title: 'Data Engineering Bootcamp',
      description: 'Three-day intensive on pipelines, orchestration and warehouse modelling. Postponed to next quarter.',
      location: 'District 5, New Cairo',
      startDate: daysFromNow(70),
      endDate: daysFromNow(72),
      capacity: 60,
      status: 'CANCELLED',
      organizerId: layla.id,
      categoryId: bySlug.get('technology')!.id,
    },
  });

  await prisma.eventStaff.createMany({
    data: [
      { eventId: techSummit.id, userId: omar.id, role: 'MANAGER' },
      { eventId: techSummit.id, userId: hassan.id, role: 'CHECK_IN_STAFF' },
      { eventId: designMeetup.id, userId: nour.id, role: 'CHECK_IN_STAFF' },
    ],
  });

  // Registrations, tickets and one completed check-in
  const registrations = [
    { userId: nour.id, eventId: techSummit.id },
    { userId: hassan.id, eventId: techSummit.id },
    { userId: nour.id, eventId: designMeetup.id },
    { userId: hassan.id, eventId: pitchNight.id },
    { userId: nour.id, eventId: runningClub.id },
    { userId: hassan.id, eventId: jazzEvening.id },
  ];

  for (const registration of registrations) {
    const created = await prisma.registration.create({ data: { ...registration, status: 'ACTIVE' } });
    const ticket = await prisma.ticket.create({
      data: { registrationId: created.id, ticketCode: ticketCode(), status: 'VALID' },
    });

    if (registration.eventId === jazzEvening.id) {
      await prisma.ticket.update({ where: { id: ticket.id }, data: { status: 'USED' } });
      await prisma.checkIn.create({
        data: { ticketId: ticket.id, checkedInBy: omar.id, checkedInAt: daysFromNow(-18) },
      });
    }
  }

  await prisma.activityLog.createMany({
    data: [
      { eventId: techSummit.id, userId: layla.id, action: 'EVENT_PUBLISHED', details: 'Cairo Tech Summit 2027 published' },
      { eventId: designMeetup.id, userId: layla.id, action: 'EVENT_PUBLISHED', details: 'Product Design Meetup #12 published' },
      { eventId: pitchNight.id, userId: omar.id, action: 'EVENT_PUBLISHED', details: 'Startup Pitch Night published' },
      { eventId: jazzEvening.id, userId: omar.id, action: 'CHECK_IN', details: 'Ticket checked in at the door' },
      { eventId: cancelled.id, userId: layla.id, action: 'EVENT_CANCELLED', details: 'Postponed to next quarter' },
    ],
  });

  console.log(`
Seeded:
  ${categories.length} categories
  7 events (${[techSummit, designMeetup, pitchNight, runningClub, workshop, jazzEvening, cancelled].length} total, statuses PUBLISHED/DRAFT/COMPLETED/CANCELLED)
  ${registrations.length} registrations with tickets, 1 checked in

Accounts (password for all: ${PASSWORD})
  Admin      admin@events.local
  Organizer  layla@events.local
  Organizer  omar@events.local
  Attendee   nour@events.local
  Attendee   hassan@events.local
`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import request from 'supertest';
import bcrypt from 'bcrypt';
import app from '../src/app';
import { prisma } from '../src/config/prisma';

const PASSWORD = 'Password123!';
const PRICE = 4.23;

let adminToken = '';
let customerToken = '';
let productId = '';

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

const shopDayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: process.env.SHOP_TIMEZONE || 'Africa/Cairo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const buckets = async (): Promise<Record<string, number>> => {
  const res = await request(app).get('/api/admin/analytics/revenue?range=7D').set(auth(adminToken));
  expect(res.status).toBe(200);
  return Object.fromEntries((res.body.data as { date: string; revenue: number }[]).map((row) => [row.date, row.revenue]));
};

beforeAll(async () => {
  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  for (const [email, role] of [
    ['tz.admin@test.local', 'ADMIN'],
    ['tz.customer@test.local', 'CUSTOMER'],
  ] as const) {
    await prisma.user.upsert({
      where: { email },
      update: {},
      create: { name: email, email, passwordHash, role },
    });
  }

  adminToken = (await request(app).post('/api/auth/login').send({ email: 'tz.admin@test.local', password: PASSWORD })).body.data.token;
  customerToken = (await request(app).post('/api/auth/login').send({ email: 'tz.customer@test.local', password: PASSWORD })).body.data.token;

  const category =
    (await prisma.category.findFirst({ where: { slug: 'timezone' } })) ??
    (await prisma.category.create({ data: { name: 'Timezone', slug: 'timezone' } }));

  const product =
    (await prisma.product.findFirst({ where: { slug: 'timezone-item' } })) ??
    (await prisma.product.create({
      data: {
        name: 'Timezone Item',
        slug: 'timezone-item',
        description: 'An item for the timezone test',
        price: PRICE,
        stock: 50,
        imageUrl: 'https://example.com/tz.png',
        categoryId: category.id,
      },
    }));
  productId = product.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('revenue buckets', () => {
  it('puts a late-evening order on the shop\'s own day, not the UTC day', async () => {
    // 22:30 UTC is already the next calendar day in Cairo (UTC+2 in winter,
    // UTC+3 in summer), so a UTC bucket shows this order under yesterday.
    const now = new Date();
    const placedAt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1, 22, 30));
    const shopDayOfOrder = shopDayFormat.format(placedAt);
    const utcDayOfOrder = placedAt.toISOString().slice(0, 10);
    expect(shopDayOfOrder).not.toBe(utcDayOfOrder);

    const before = await buckets();

    await request(app).delete('/api/cart').set(auth(customerToken));
    await request(app)
      .post('/api/cart/items')
      .set(auth(customerToken))
      .send({ productId, quantity: 1 })
      .expect(200);

    const order = await request(app).post('/api/orders').set(auth(customerToken)).send({
      shippingAddress: '1 Timezone Street',
      city: 'Cairo',
      phone: '+201000000000',
      paymentMethod: 'CASH_ON_DELIVERY',
    });
    expect(order.status).toBe(201);

    await prisma.order.update({ where: { id: order.body.data.id }, data: { createdAt: placedAt } });

    const after = await buckets();
    const delta = (day: string) => Number(((after[day] ?? 0) - (before[day] ?? 0)).toFixed(2));

    expect(delta(shopDayOfOrder)).toBeCloseTo(PRICE, 2);
    expect(delta(utcDayOfOrder)).toBe(0);
  });

  it('returns one bucket per day of the range, ending today', async () => {
    const days = Object.keys(await buckets()).sort();
    expect(days).toHaveLength(7);
    expect(days[days.length - 1]).toBe(shopDayFormat.format(new Date()));
  });
});

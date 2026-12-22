import request from 'supertest';
import bcrypt from 'bcrypt';
import app from '../src/app';
import { prisma } from '../src/config/prisma';

const PASSWORD = 'Password123!';

let adminToken = '';
let customerToken = '';
let categoryId = '';
let productId = '';

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

async function orderFor(quantity: number): Promise<{ id: string }> {
  await request(app).delete('/api/cart').set(auth(customerToken));
  await request(app)
    .post('/api/cart/items')
    .set(auth(customerToken))
    .send({ productId, quantity })
    .expect(200);

  const order = await request(app).post('/api/orders').set(auth(customerToken)).send({
    shippingAddress: '1 Cancellation Street',
    city: 'Cairo',
    phone: '+201000000000',
    paymentMethod: 'CASH_ON_DELIVERY',
  });
  expect(order.status).toBe(201);
  return { id: order.body.data.id };
}

const setStatus = (orderId: string, status: string) =>
  request(app).patch(`/api/orders/admin/${orderId}/status`).set(auth(adminToken)).send({ status });

beforeAll(async () => {
  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  for (const [email, role] of [
    ['cancel.admin@test.local', 'ADMIN'],
    ['cancel.customer@test.local', 'CUSTOMER'],
  ] as const) {
    await prisma.user.upsert({
      where: { email },
      update: {},
      create: { name: email, email, passwordHash, role },
    });
  }

  adminToken = (await request(app).post('/api/auth/login').send({ email: 'cancel.admin@test.local', password: PASSWORD })).body.data.token;
  customerToken = (await request(app).post('/api/auth/login').send({ email: 'cancel.customer@test.local', password: PASSWORD })).body.data.token;

  const category = await request(app)
    .post('/api/categories')
    .set(auth(adminToken))
    .send({ name: 'Cancellation', slug: 'cancellation' });
  categoryId = category.body.data?.id ?? (await prisma.category.findFirst({ where: { slug: 'cancellation' } }))!.id;

  const product = await request(app).post('/api/products').set(auth(adminToken)).send({
    name: 'Cancellable Item',
    slug: 'cancellable-item',
    description: 'An item for the cancellation tests',
    price: 40,
    stock: 20,
    imageUrl: 'https://example.com/c.png',
    categoryId,
  });
  productId = product.body.data?.id ?? (await prisma.product.findFirst({ where: { slug: 'cancellable-item' } }))!.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('cancelling an order', () => {
  it('returns the stock when the order has not shipped', async () => {
    const before = (await prisma.product.findUnique({ where: { id: productId } }))!.stock;
    const order = await orderFor(3);

    const afterOrder = (await prisma.product.findUnique({ where: { id: productId } }))!.stock;
    expect(afterOrder).toBe(before - 3);

    const cancelled = await setStatus(order.id, 'CANCELLED');
    expect(cancelled.status).toBe(200);

    const afterCancel = (await prisma.product.findUnique({ where: { id: productId } }))!.stock;
    expect(afterCancel).toBe(before);
  });

  it('refuses to cancel an order that has already shipped and leaves the stock alone', async () => {
    const order = await orderFor(2);
    expect((await setStatus(order.id, 'PROCESSING')).status).toBe(200);
    expect((await setStatus(order.id, 'SHIPPED')).status).toBe(200);

    const stockBefore = (await prisma.product.findUnique({ where: { id: productId } }))!.stock;
    const res = await setStatus(order.id, 'CANCELLED');

    expect(res.status).toBe(409);
    expect(res.body.message).toContain('can no longer be cancelled');

    const stockAfter = (await prisma.product.findUnique({ where: { id: productId } }))!.stock;
    expect(stockAfter).toBe(stockBefore);

    const still = await request(app).get(`/api/orders/${order.id}`).set(auth(customerToken));
    expect(still.body.data.status).toBe('SHIPPED');
  });

  it('still refuses a second cancellation', async () => {
    const order = await orderFor(1);
    expect((await setStatus(order.id, 'CANCELLED')).status).toBe(200);
    expect((await setStatus(order.id, 'CANCELLED')).status).toBe(409);
  });

  it('returns the stock once when two cancellations arrive together', async () => {
    const before = (await prisma.product.findUnique({ where: { id: productId } }))!.stock;
    const order = await orderFor(2);
    expect((await prisma.product.findUnique({ where: { id: productId } }))!.stock).toBe(before - 2);

    const answers = await Promise.all([setStatus(order.id, 'CANCELLED'), setStatus(order.id, 'CANCELLED')]);

    expect(answers.map((res) => res.status).sort()).toEqual([200, 409]);
    expect((await prisma.product.findUnique({ where: { id: productId } }))!.stock).toBe(before);
  });
});

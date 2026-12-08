import request from 'supertest';
import bcrypt from 'bcrypt';
import app from '../src/app';
import { prisma } from '../src/config/prisma';

const PASSWORD = 'Password123!';

let adminToken: string;
let customerToken: string;
let categoryId: string;
let productAId: string;
let productBId: string;

const login = async (email: string) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: PASSWORD });
  expect(res.status).toBe(200);
  return res.body.data.token as string;
};

beforeAll(async () => {
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.review.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  await prisma.user.create({ data: { name: 'Store Admin', email: 'admin@test.local', passwordHash, role: 'ADMIN' } });
  await prisma.user.create({ data: { name: 'Test Customer', email: 'customer@test.local', passwordHash, role: 'CUSTOMER' } });

  const category = await prisma.category.create({
    data: { name: 'Test Category', slug: 'test-category', description: 'Fixtures for the API suite' },
  });
  categoryId = category.id;

  const productA = await prisma.product.create({
    data: {
      name: 'Test Keyboard',
      slug: 'test-keyboard',
      description: 'A mechanical keyboard used as a test fixture.',
      price: 120,
      stock: 10,
      imageUrl: 'https://example.com/keyboard.png',
      categoryId,
    },
  });
  const productB = await prisma.product.create({
    data: {
      name: 'Test Mouse',
      slug: 'test-mouse',
      description: 'A wireless mouse used as a test fixture.',
      price: 45.5,
      stock: 3,
      imageUrl: 'https://example.com/mouse.png',
      categoryId,
    },
  });
  productAId = productA.id;
  productBId = productB.id;

  adminToken = await login('admin@test.local');
  customerToken = await login('customer@test.local');
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('health and auth', () => {
  test('health endpoint answers ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('register creates a customer and returns a token', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'New Shopper', email: 'shopper@test.local', password: 'Password123!' });

    expect(res.status).toBe(201);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.email).toBe('shopper@test.local');
    expect(res.body.data.user.role).toBe('CUSTOMER');
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  test('register rejects a short password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Short Pass', email: 'short@test.local', password: '123' });
    expect(res.status).toBe(400);
  });

  test('register rejects a duplicate email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Copy Cat', email: 'customer@test.local', password: 'Password123!' });
    expect(res.status).toBe(409);
  });

  test('login rejects a wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'customer@test.local', password: 'wrong-password' });
    expect(res.status).toBe(401);
  });

  test('me returns the signed-in user', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${customerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe('customer@test.local');
  });
});

describe('catalogue', () => {
  test('public listing returns the fixtures', async () => {
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    const names = (res.body.data as any[]).map((product) => product.name);
    expect(names).toEqual(expect.arrayContaining(['Test Keyboard', 'Test Mouse']));
  });

  test('search narrows the listing', async () => {
    const res = await request(app).get('/api/products?search=Keyboard');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].name).toBe('Test Keyboard');
  });

  test('a customer cannot create a product', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        name: 'Sneaky Product',
        slug: 'sneaky-product',
        description: 'This should never be created.',
        price: 10,
        stock: 1,
        imageUrl: 'https://example.com/sneaky.png',
        categoryId,
      });
    expect(res.status).toBe(403);
  });

  test('an admin can create a product', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Test Monitor',
        slug: 'test-monitor',
        description: 'A monitor created through the admin endpoint.',
        price: 300,
        stock: 5,
        imageUrl: 'https://example.com/monitor.png',
        categoryId,
      });
    expect(res.status).toBe(201);
    expect(res.body.data.slug).toBe('test-monitor');
  });
});

describe('cart and checkout', () => {
  beforeEach(async () => {
    await prisma.cartItem.deleteMany();
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.product.update({ where: { id: productAId }, data: { stock: 10 } });
    await prisma.product.update({ where: { id: productBId }, data: { stock: 3 } });
  });

  test('adding items fills the cart and totals are computed on the server', async () => {
    await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId: productAId, quantity: 2 })
      .expect(200);

    await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId: productBId, quantity: 1 })
      .expect(200);

    const res = await request(app).get('/api/cart').set('Authorization', `Bearer ${customerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.totalItems).toBe(3);
    expect(res.body.data.totalAmount).toBeCloseTo(285.5, 2);
  });

  test('checkout creates an order, decrements stock and empties the cart', async () => {
    await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId: productAId, quantity: 2 })
      .expect(200);

    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ shippingAddress: '12 Test Street', city: 'Cairo', phone: '+20 100 000 0000' });

    expect(res.status).toBe(201);
    expect(res.body.data.totalAmount).toBeCloseTo(240, 2);

    const product = await prisma.product.findUnique({ where: { id: productAId } });
    expect(product?.stock).toBe(8);

    const cart = await request(app).get('/api/cart').set('Authorization', `Bearer ${customerToken}`);
    expect(cart.body.data.totalItems).toBe(0);
  });

  test('checkout with an empty cart is rejected', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ shippingAddress: '12 Test Street', city: 'Cairo', phone: '+20 100 000 0000' });

    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.status).toBeLessThan(500);
  });

  test('an order larger than the stock is rejected and leaves stock untouched', async () => {
    await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId: productBId, quantity: 5 });

    const oversell = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ shippingAddress: '12 Test Street', city: 'Cairo', phone: '+20 100 000 0000' });

    expect(oversell.status).toBeGreaterThanOrEqual(400);
    expect(oversell.status).toBeLessThan(500);

    const product = await prisma.product.findUnique({ where: { id: productBId } });
    expect(product?.stock).toBe(3);
  });

  test('order history returns the customer order', async () => {
    await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId: productBId, quantity: 1 })
      .expect(200);

    await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ shippingAddress: '12 Test Street', city: 'Cairo', phone: '+20 100 000 0000' })
      .expect(201);

    const res = await request(app).get('/api/orders').set('Authorization', `Bearer ${customerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data[0].items.length).toBeGreaterThanOrEqual(1);
  });
});

describe('admin analytics', () => {
  beforeAll(async () => {
    await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId: productAId, quantity: 1 })
      .expect(200);

    await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ shippingAddress: '12 Test Street', city: 'Cairo', phone: '+20 100 000 0000' })
      .expect(201);
  });

  test('a customer cannot read the analytics', async () => {
    const res = await request(app)
      .get('/api/admin/analytics/overview')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(res.status).toBe(403);
  });

  test('an admin reads the overview with real totals', async () => {
    const res = await request(app)
      .get('/api/admin/analytics/overview')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(Number(res.body.data.totalRevenue)).toBeGreaterThan(0);
    expect(Number(res.body.data.totalOrders)).toBeGreaterThan(0);
  });
});

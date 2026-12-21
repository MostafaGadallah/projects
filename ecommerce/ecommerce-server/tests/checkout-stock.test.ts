import request from 'supertest';
import bcrypt from 'bcrypt';
import app from '../src/app';
import { prisma } from '../src/config/prisma';

const PASSWORD = 'Password123!';

let adminToken = '';
let firstToken = '';
let secondToken = '';
let secondUserId = '';
let productId = '';

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

const fillCart = async (token: string) => {
  await request(app).delete('/api/cart').set(auth(token));
  await request(app)
    .post('/api/cart/items')
    .set(auth(token))
    .send({ productId, quantity: 1 })
    .expect(200);
};

const checkout = (token: string) =>
  request(app).post('/api/orders').set(auth(token)).send({
    shippingAddress: '7 Race Street',
    city: 'Cairo',
    phone: '+201000000001',
    paymentMethod: 'CASH_ON_DELIVERY',
  });

beforeAll(async () => {
  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  for (const [email, role] of [
    ['race.admin@test.local', 'ADMIN'],
    ['race.first@test.local', 'CUSTOMER'],
    ['race.second@test.local', 'CUSTOMER'],
  ] as const) {
    await prisma.user.upsert({
      where: { email },
      update: {},
      create: { name: email, email, passwordHash, role },
    });
  }

  const login = async (email: string) =>
    (await request(app).post('/api/auth/login').send({ email, password: PASSWORD })).body.data.token as string;

  adminToken = await login('race.admin@test.local');
  firstToken = await login('race.first@test.local');
  secondToken = await login('race.second@test.local');
  secondUserId = (await prisma.user.findUnique({ where: { email: 'race.second@test.local' } }))!.id;

  const category = await request(app)
    .post('/api/categories')
    .set(auth(adminToken))
    .send({ name: 'Race', slug: 'race' });
  const categoryId = category.body.data?.id ?? (await prisma.category.findFirst({ where: { slug: 'race' } }))!.id;

  const product = await request(app).post('/api/products').set(auth(adminToken)).send({
    name: 'Last Unit',
    slug: 'last-unit',
    description: 'One unit, two shoppers',
    price: 55,
    stock: 1,
    imageUrl: 'https://example.com/last.png',
    categoryId,
  });
  productId = product.body.data?.id ?? (await prisma.product.findFirst({ where: { slug: 'last-unit' } }))!.id;
  await prisma.product.update({ where: { id: productId }, data: { stock: 1 } });

  await fillCart(firstToken);
  await fillCart(secondToken);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('a cart read before the last unit was sold', () => {
  it('refuses the second checkout instead of selling stock twice', async () => {
    // Both shoppers loaded a cart while the product still had one unit.
    const staleCart = await prisma.cart.findUnique({
      where: { userId: secondUserId },
      include: { items: { include: { product: true } } },
    });
    expect(staleCart!.items[0].product.stock).toBe(1);

    const first = await checkout(firstToken);
    expect(first.status).toBe(201);
    expect((await prisma.product.findUnique({ where: { id: productId } }))!.stock).toBe(0);

    // The second shopper's page still shows one unit in stock, so the check
    // before the transaction passes on what it read a moment ago.
    const realFindUnique = prisma.cart.findUnique.bind(prisma.cart);
    const spy = jest
      .spyOn(prisma.cart, 'findUnique')
      .mockImplementation(((args: any) =>
        args?.where?.userId === secondUserId
          ? Promise.resolve(staleCart)
          : (realFindUnique as any)(args)) as any);

    let second;
    try {
      second = await checkout(secondToken);
    } finally {
      spy.mockRestore();
    }

    expect(second!.status).toBe(400);
    expect((await prisma.product.findUnique({ where: { id: productId } }))!.stock).toBe(0);
    expect(await prisma.order.count({ where: { items: { some: { productId } } } })).toBe(1);
  });
});

describe('two checkouts that arrive together', () => {
  it('sells the single unit once and refuses the other shopper', async () => {
    const raceCategory = (await prisma.category.findFirst({ where: { slug: 'race' } }))!;
    const product = await request(app).post('/api/products').set(auth(adminToken)).send({
      name: 'Raced Unit',
      slug: 'raced-unit',
      description: 'One unit, two checkouts at the same moment',
      price: 30,
      stock: 1,
      imageUrl: 'https://example.com/r.png',
      categoryId: raceCategory.id,
    });
    const racedId = product.body.data?.id ?? (await prisma.product.findFirst({ where: { slug: 'raced-unit' } }))!.id;

    const fill = async (token: string) => {
      await request(app).delete('/api/cart').set(auth(token));
      await request(app).post('/api/cart/items').set(auth(token)).send({ productId: racedId, quantity: 1 }).expect(200);
    };
    await fill(firstToken);
    await fill(secondToken);

    const answers = await Promise.all([checkout(firstToken), checkout(secondToken)]);

    expect(answers.map((res) => res.status).sort()).toEqual([201, 400]);
    expect((await prisma.product.findUnique({ where: { id: racedId } }))!.stock).toBe(0);
    expect(await prisma.order.count({ where: { items: { some: { productId: racedId } } } })).toBe(1);
  });
});

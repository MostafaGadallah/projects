import request from 'supertest';
import bcrypt from 'bcrypt';
import app from '../src/app';
import { prisma } from '../src/config/prisma';

const PASSWORD = 'Password123!';

let adminToken: string;
let ownerToken: string;
let otherToken: string;
let categoryId: string;
let productId: string;
let reviewId: string;
let orderId: string;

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
  await prisma.user.create({ data: { name: 'Coverage Admin', email: 'cov-admin@test.local', passwordHash, role: 'ADMIN' } });
  await prisma.user.create({ data: { name: 'Coverage Owner', email: 'cov-owner@test.local', passwordHash, role: 'CUSTOMER' } });
  await prisma.user.create({ data: { name: 'Coverage Other', email: 'cov-other@test.local', passwordHash, role: 'CUSTOMER' } });

  const category = await prisma.category.create({ data: { name: 'Coverage Category', slug: 'coverage-category' } });
  categoryId = category.id;

  const product = await prisma.product.create({
    data: {
      name: 'Coverage Lamp',
      slug: 'coverage-lamp',
      description: 'A desk lamp created for the coverage suite.',
      price: 60,
      stock: 8,
      imageUrl: 'https://example.com/lamp.png',
      categoryId,
    },
  });
  productId = product.id;

  await prisma.product.create({
    data: {
      name: 'Coverage Cable',
      slug: 'coverage-cable',
      description: 'A short cable created for the coverage suite.',
      price: 15,
      stock: 20,
      imageUrl: 'https://example.com/cable.png',
      categoryId,
    },
  });

  adminToken = await login('cov-admin@test.local');
  ownerToken = await login('cov-owner@test.local');
  otherToken = await login('cov-other@test.local');
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('cart lifecycle', () => {
  test('an anonymous request is rejected', async () => {
    const res = await request(app).get('/api/cart');
    expect(res.status).toBe(401);
  });

  test('adding an item computes the subtotal and the cart total', async () => {
    const res = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ productId, quantity: 2 });

    expect(res.status).toBe(200);
    expect(res.body.data.items).toHaveLength(1);
    expect(res.body.data.items[0].subtotal).toBe(120);
    expect(res.body.data.totalItems).toBe(2);
    expect(res.body.data.totalAmount).toBe(120);
  });

  test('updating the quantity recomputes the totals', async () => {
    const cart = await request(app).get('/api/cart').set('Authorization', `Bearer ${ownerToken}`);
    const itemId = cart.body.data.items[0].id;

    const res = await request(app)
      .patch(`/api/cart/items/${itemId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ quantity: 3 });

    expect(res.status).toBe(200);
    expect(res.body.data.totalItems).toBe(3);
    expect(res.body.data.totalAmount).toBe(180);
  });

  test('a zero quantity is rejected', async () => {
    const cart = await request(app).get('/api/cart').set('Authorization', `Bearer ${ownerToken}`);
    const itemId = cart.body.data.items[0].id;

    const res = await request(app)
      .patch(`/api/cart/items/${itemId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ quantity: 0 });

    expect(res.status).toBe(400);
  });

  test('removing the item empties the cart', async () => {
    const cart = await request(app).get('/api/cart').set('Authorization', `Bearer ${ownerToken}`);
    const itemId = cart.body.data.items[0].id;

    const res = await request(app)
      .delete(`/api/cart/items/${itemId}`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.items).toHaveLength(0);
    expect(res.body.data.totalAmount).toBe(0);
  });

  test('clearing a cart that has an item leaves it empty', async () => {
    await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ productId, quantity: 1 });

    const res = await request(app).delete('/api/cart').set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.items).toHaveLength(0);
  });
});

describe('product browsing and administration', () => {
  test('sorting by price ascending orders the cheapest first', async () => {
    const res = await request(app).get('/api/products?sortBy=price-asc');
    expect(res.status).toBe(200);
    const prices = res.body.data.map((p: { price: number }) => p.price);
    expect(prices).toEqual([...prices].sort((a: number, b: number) => a - b));
  });

  test('a price range narrows the listing', async () => {
    const res = await request(app).get('/api/products?minPrice=50&maxPrice=100');
    expect(res.status).toBe(200);
    expect(res.body.data.every((p: { price: number }) => p.price >= 50 && p.price <= 100)).toBe(true);
    expect(res.body.data.some((p: { id: string }) => p.id === productId)).toBe(true);
  });

  test('filtering by category keeps only that category', async () => {
    const res = await request(app).get(`/api/products?category=${categoryId}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(2);
  });

  test('an unknown product id answers 404', async () => {
    const res = await request(app).get('/api/products/00000000-0000-4000-8000-000000000000');
    expect(res.status).toBe(404);
  });

  test('an admin can change a price and a customer cannot', async () => {
    const denied = await request(app)
      .patch(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ price: 99 });
    expect(denied.status).toBe(403);

    const allowed = await request(app)
      .patch(`/api/products/${productId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ price: 99 });
    expect(allowed.status).toBe(200);

    const read = await request(app).get(`/api/products/${productId}`);
    expect(read.body.data.price).toBe(99);
  });
});

describe('categories', () => {
  test('an admin creates a category that then appears in the list', async () => {
    const created = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Coverage Extra', slug: 'coverage-extra' });
    expect(created.status).toBe(201);

    const list = await request(app).get('/api/categories');
    expect(list.status).toBe(200);
    expect(list.body.data.some((c: { slug: string }) => c.slug === 'coverage-extra')).toBe(true);
  });

  test('a malformed slug is rejected', async () => {
    const res = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Bad Slug', slug: 'Not A Slug' });
    expect(res.status).toBe(400);
  });
});

describe('reviews', () => {
  test('a customer reviews a product and it appears in the listing', async () => {
    const created = await request(app)
      .post(`/api/products/${productId}/reviews`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ rating: 5, comment: 'Works exactly as described.' });
    expect(created.status).toBe(201);
    reviewId = created.body.data.id;

    const list = await request(app).get(`/api/products/${productId}/reviews`);
    expect(list.status).toBe(200);
    expect(list.body.data.some((r: { id: string }) => r.id === reviewId)).toBe(true);
  });

  test('a rating outside 1 to 5 is rejected', async () => {
    const res = await request(app)
      .post(`/api/products/${productId}/reviews`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ rating: 6, comment: 'Out of range rating.' });
    expect(res.status).toBe(400);
  });

  test('another customer cannot edit the review', async () => {
    const res = await request(app)
      .patch(`/api/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ rating: 1 });
    expect(res.status).toBe(403);
  });

  test('the author edits it and then deletes it', async () => {
    const edited = await request(app)
      .patch(`/api/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ rating: 4, comment: 'Still good after a week of use.' });
    expect(edited.status).toBe(200);
    expect(edited.body.data.rating).toBe(4);

    const removed = await request(app)
      .delete(`/api/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(removed.status).toBe(200);
  });
});

describe('orders and analytics', () => {
  test('a customer checks out and an admin advances the status', async () => {
    await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ productId, quantity: 1 });

    const created = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ shippingAddress: '12 Nile Street, Apt 4', city: 'Cairo', phone: '01000000000' });
    expect(created.status).toBe(201);
    orderId = created.body.data.id;

    const denied = await request(app)
      .patch(`/api/orders/admin/${orderId}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'SHIPPED' });
    expect(denied.status).toBe(403);

    const advanced = await request(app)
      .patch(`/api/orders/admin/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'SHIPPED' });
    expect(advanced.status).toBe(200);
    expect(advanced.body.data.status).toBe('SHIPPED');
  });

  test('an invalid status is rejected', async () => {
    const res = await request(app)
      .patch(`/api/orders/admin/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'TELEPORTED' });
    expect(res.status).toBe(400);
  });

  test('another customer cannot read the order', async () => {
    const res = await request(app)
      .get(`/api/orders/${orderId}`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(res.status).toBe(403);
  });

  test('the admin order list includes the order', async () => {
    const res = await request(app).get('/api/orders/admin/all').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.some((o: { id: string }) => o.id === orderId)).toBe(true);
  });

  test('the analytics endpoints answer for an admin and refuse a customer', async () => {
    for (const path of ['/overview', '/revenue', '/top-products', '/order-status']) {
      const ok = await request(app).get(`/api/admin/analytics${path}`).set('Authorization', `Bearer ${adminToken}`);
      expect(ok.status).toBe(200);
      expect(ok.body.success).toBe(true);

      const denied = await request(app).get(`/api/admin/analytics${path}`).set('Authorization', `Bearer ${ownerToken}`);
      expect(denied.status).toBe(403);
    }
  });

  test('an unknown route answers 404 with the error shape', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

describe('stock and listing edges', () => {
  test('adding more than the stock on hand is refused', async () => {
    const res = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ productId, quantity: 500 });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('an out-of-stock product cannot be added to the cart', async () => {
    const sold = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Coverage Sold Out',
        slug: 'coverage-sold-out',
        description: 'A product with no stock left for the coverage suite.',
        price: 25,
        stock: 0,
        imageUrl: 'https://example.com/sold-out.png',
        categoryId,
      });
    expect(sold.status).toBe(201);

    const res = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ productId: sold.body.data.id, quantity: 1 });
    expect(res.status).toBe(400);
  });

  test('the listing reports pagination metadata', async () => {
    const res = await request(app).get('/api/products?page=1&limit=1');
    expect(res.status).toBe(200);
    expect(res.body.meta.page).toBe(1);
    expect(res.body.meta.limit).toBe(1);
    expect(res.body.meta.total).toBeGreaterThanOrEqual(2);
    expect(res.body.data).toHaveLength(1);
  });

  test('search matches part of a product name', async () => {
    const res = await request(app).get('/api/products?search=Lamp');
    expect(res.status).toBe(200);
    expect(res.body.data.some((p: { id: string }) => p.id === productId)).toBe(true);
    expect(res.body.data.every((p: { name: string }) => p.name.toLowerCase().includes('lamp'))).toBe(true);
  });

  test('a weak password is rejected at registration', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Weak Password', email: 'weak@test.local', password: '123' });
    expect(res.status).toBe(400);
  });

  test('a deleted product disappears from the listing', async () => {
    const created = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Coverage Disposable',
        slug: 'coverage-disposable',
        description: 'A product created only to be deleted again.',
        price: 5,
        stock: 2,
        imageUrl: 'https://example.com/disposable.png',
        categoryId,
      });
    const disposableId = created.body.data.id;

    const removed = await request(app)
      .delete(`/api/products/${disposableId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(removed.status).toBe(200);

    const list = await request(app).get('/api/products?limit=100');
    expect(list.body.data.some((p: { id: string }) => p.id === disposableId)).toBe(false);
  });
});

describe('cart isolation and order access', () => {
  test('carts are per user', async () => {
    await request(app).delete('/api/cart').set('Authorization', `Bearer ${ownerToken}`);
    await request(app).delete('/api/cart').set('Authorization', `Bearer ${otherToken}`);

    await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ productId, quantity: 1 });

    const ownerCart = await request(app).get('/api/cart').set('Authorization', `Bearer ${ownerToken}`);
    expect(ownerCart.body.data.items).toHaveLength(0);

    const otherCart = await request(app).get('/api/cart').set('Authorization', `Bearer ${otherToken}`);
    expect(otherCart.body.data.items).toHaveLength(1);
  });

  test('an admin can read a customer order and an unknown order answers 404', async () => {
    const mine = await request(app).get('/api/orders').set('Authorization', `Bearer ${ownerToken}`);
    const existing = mine.body.data[0];
    expect(existing).toBeDefined();

    const asAdmin = await request(app).get(`/api/orders/${existing.id}`).set('Authorization', `Bearer ${adminToken}`);
    expect(asAdmin.status).toBe(200);

    const missing = await request(app)
      .get('/api/orders/00000000-0000-4000-8000-000000000000')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(missing.status).toBe(404);
  });

  test('updating an unknown product answers 404', async () => {
    const res = await request(app)
      .patch('/api/products/00000000-0000-4000-8000-000000000000')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ price: 10 });
    expect(res.status).toBe(404);
  });
});

describe('product detail by slug', () => {
  test('the detail endpoint accepts a slug and reports the average rating', async () => {
    const review = await request(app)
      .post(`/api/products/${productId}/reviews`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ rating: 3, comment: 'Average lamp, works fine.' });
    expect(review.status).toBe(201);

    const bySlug = await request(app).get('/api/products/coverage-lamp');
    expect(bySlug.status).toBe(200);
    expect(bySlug.body.data.id).toBe(productId);
    expect(bySlug.body.data.reviewCount).toBe(1);
    expect(bySlug.body.data.rating).toBe(3);
  });

  test('an unknown slug answers 404', async () => {
    const res = await request(app).get('/api/products/no-such-product');
    expect(res.status).toBe(404);
  });
});

describe('category integrity', () => {
  test('deleting a category that still has products is refused', async () => {
    const category = await request(app)
      .post('/api/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Coverage Busy', slug: 'coverage-busy' });
    expect(category.status).toBe(201);
    const busyId = category.body.data.id;

    await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Coverage Busy Product',
        slug: 'coverage-busy-product',
        description: 'A product that keeps its category from being deleted.',
        price: 12,
        stock: 3,
        imageUrl: 'https://example.com/busy.png',
        categoryId: busyId,
      });

    const res = await request(app).delete(`/api/categories/${busyId}`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('product');
  });
});

describe('product deletion safety', () => {
  test('a product that appears in an order cannot be deleted', async () => {
    const orderedProduct = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Coverage Ordered',
        slug: 'coverage-ordered',
        description: 'A product bought once so it cannot be deleted.',
        price: 30,
        stock: 5,
        imageUrl: 'https://example.com/ordered.png',
        categoryId,
      });
    const orderedId = orderedProduct.body.data.id;

    await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ productId: orderedId, quantity: 1 });
    const order = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ shippingAddress: '4 Pyramids Road, Giza', city: 'Giza', phone: '01111111111' });
    expect(order.status).toBe(201);

    const res = await request(app).delete(`/api/products/${orderedId}`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(409);
    expect(res.body.message).toContain('past orders');

    const still = await request(app).get(`/api/products/${orderedId}`);
    expect(still.status).toBe(200);
  });
});

describe('query parameter validation', () => {
  test('a non-numeric price filter answers 400 instead of crashing', async () => {
    const res = await request(app).get('/api/products?minPrice=abc');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('a negative price filter is rejected too', async () => {
    const res = await request(app).get('/api/products?maxPrice=-10');
    expect(res.status).toBe(400);
  });

  test('a valid price range still works', async () => {
    const res = await request(app).get('/api/products?minPrice=1&maxPrice=1000');
    expect(res.status).toBe(200);
  });

  test('an out-of-range page answers an empty list, not an error', async () => {
    const res = await request(app).get('/api/products?page=99999');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(0);
  });
});

describe('order status rules', () => {
  test('cancelling an order returns its stock and a cancelled order cannot change again', async () => {
    const stocked = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Coverage Restock',
        slug: 'coverage-restock',
        description: 'A product used to check that cancelling restores stock.',
        price: 20,
        stock: 10,
        imageUrl: 'https://example.com/restock.png',
        categoryId,
      });
    const restockId = stocked.body.data.id;

    await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ productId: restockId, quantity: 3 });

    const order = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ shippingAddress: '9 Corniche El Nil, Cairo', city: 'Cairo', phone: '01222222222' });
    expect(order.status).toBe(201);

    const afterCheckout = await request(app).get(`/api/products/${restockId}`);
    expect(afterCheckout.body.data.stock).toBe(7);

    const cancelled = await request(app)
      .patch(`/api/orders/admin/${order.body.data.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'CANCELLED' });
    expect(cancelled.status).toBe(200);

    const afterCancel = await request(app).get(`/api/products/${restockId}`);
    expect(afterCancel.body.data.stock).toBe(10);

    const again = await request(app)
      .patch(`/api/orders/admin/${order.body.data.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'PENDING' });
    expect(again.status).toBe(409);
  });

  test('a delivered order cannot be moved back', async () => {
    await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ productId, quantity: 1 });
    const order = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ shippingAddress: '2 Tahrir Square, Cairo', city: 'Cairo', phone: '01333333333' });

    await request(app)
      .patch(`/api/orders/admin/${order.body.data.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'DELIVERED' });

    const back = await request(app)
      .patch(`/api/orders/admin/${order.body.data.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'PENDING' });
    expect(back.status).toBe(409);
  });
});

describe('email case handling', () => {
  test('the same address in a different case is treated as one account', async () => {
    const first = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Coverage Case', email: 'cov-case@test.local', password: 'Password123!' });
    expect(first.status).toBe(201);

    const duplicate = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Coverage Case Two', email: 'COV-CASE@TEST.LOCAL', password: 'Password123!' });
    expect(duplicate.status).toBe(409);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'Cov-Case@Test.Local', password: 'Password123!' });
    expect(login.status).toBe(200);
  });
});

describe('order status progression', () => {
  test('a shipped order cannot be moved back to an earlier stage', async () => {
    const created = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Coverage Progression',
        slug: 'coverage-progression',
        description: 'A product used to check that order status only moves forward.',
        price: 30,
        stock: 5,
        imageUrl: 'https://example.com/progression.png',
        categoryId,
      });
    const progressionId = created.body.data.id;

    await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ productId: progressionId, quantity: 2 });

    const order = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ shippingAddress: '3 Nile Street, Cairo', city: 'Cairo', phone: '01444444444' });
    expect(order.status).toBe(201);
    const orderId2 = order.body.data.id;

    const shipped = await request(app)
      .patch(`/api/orders/admin/${orderId2}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'SHIPPED' });
    expect(shipped.status).toBe(200);

    const back = await request(app)
      .patch(`/api/orders/admin/${orderId2}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'PROCESSING' });
    expect(back.status).toBe(409);

    const detail = await request(app)
      .get(`/api/orders/${orderId2}`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(detail.body.data.status).toBe('SHIPPED');

    const forward = await request(app)
      .patch(`/api/orders/admin/${orderId2}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'DELIVERED' });
    expect(forward.status).toBe(200);
  });
});

describe('analytics filters', () => {
  test('an unreadable top-products limit falls back to the default instead of an empty list', async () => {
    const res = await request(app)
      .get('/api/admin/analytics/top-products?limit=abc')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.data.length).toBeLessThanOrEqual(5);
  });

  test('a negative top-products limit falls back too', async () => {
    const res = await request(app)
      .get('/api/admin/analytics/top-products?limit=-3')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  test('an unknown revenue range is rejected instead of quietly meaning 30 days', async () => {
    const res = await request(app)
      .get('/api/admin/analytics/revenue?range=banana')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(400);
  });

  test('a known revenue range still answers its own number of days', async () => {
    const res = await request(app)
      .get('/api/admin/analytics/revenue?range=7D')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(7);
  });
});

describe('listing limit cap', () => {
  test('an oversized page size is capped at 100', async () => {
    const res = await request(app).get('/api/products?limit=500');
    expect(res.status).toBe(200);
    expect(res.body.meta.limit).toBe(100);
  });

  test('a non-numeric page size falls back to the default', async () => {
    const res = await request(app).get('/api/products?limit=abc');
    expect(res.status).toBe(200);
    expect(res.body.meta.limit).toBe(12);
  });
});

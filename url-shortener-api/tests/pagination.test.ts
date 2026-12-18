import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/database';

afterAll(async () => {
  await prisma.$disconnect();
});

beforeEach(async () => {
  await prisma.shortLink.deleteMany();
});

async function seedLinks(count: number) {
  for (let i = 1; i <= count; i += 1) {
    const res = await request(app).post('/api/links').send({ targetUrl: `https://example.com/page-${i}` });
    expect(res.status).toBe(201);
  }
}

describe('paging the link list', () => {
  it('defaults to 20 per page and reports where the caller is', async () => {
    await seedLinks(25);

    const first = await request(app).get('/api/links');
    expect(first.status).toBe(200);
    expect(first.body.data.items).toHaveLength(20);
    expect(first.body.data.total).toBe(25);
    expect(first.body.data.page).toBe(1);
    expect(first.body.data.limit).toBe(20);
    expect(first.body.data.pages).toBe(2);
    expect(first.body.data.hasMore).toBe(true);

    const second = await request(app).get('/api/links?page=2');
    expect(second.body.data.items).toHaveLength(5);
    expect(second.body.data.hasMore).toBe(false);
  });

  it('honours a smaller limit and keeps the newest first across pages', async () => {
    await seedLinks(6);

    const first = await request(app).get('/api/links?limit=4');
    const second = await request(app).get('/api/links?limit=4&page=2');

    expect(first.body.data.items).toHaveLength(4);
    expect(second.body.data.items).toHaveLength(2);

    const codes = [...first.body.data.items, ...second.body.data.items].map((item: { code: string }) => item.code);
    expect(new Set(codes).size).toBe(6);
    expect(first.body.data.items[0].targetUrl).toBe('https://example.com/page-6');
    expect(second.body.data.items[1].targetUrl).toBe('https://example.com/page-1');
  });

  it('refuses a page or limit that is not a positive whole number', async () => {
    for (const query of ['?page=0', '?page=-1', '?page=abc', '?limit=0', '?limit=101', '?limit=2.5']) {
      const res = await request(app).get(`/api/links${query}`);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }
  });

  it('answers an empty first page on an empty database', async () => {
    const res = await request(app).get('/api/links');
    expect(res.status).toBe(200);
    expect(res.body.data.items).toHaveLength(0);
    expect(res.body.data.total).toBe(0);
    expect(res.body.data.pages).toBe(1);
    expect(res.body.data.hasMore).toBe(false);
  });

  it('gives every listed link a shortUrl', async () => {
    await seedLinks(2);
    const res = await request(app).get('/api/links');
    for (const item of res.body.data.items) {
      expect(item.shortUrl.endsWith(`/${item.code}`)).toBe(true);
    }
  });
});

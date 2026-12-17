import { describe, it, expect } from 'vitest';
import { LinkService } from '../src/services/link.service';
import type { LinkRepository } from '../src/repositories/link.repository';

interface FakeCall {
  code: string;
  targetUrl: string;
}

function fakeRepo(options: { failTimes: number; taken?: string[] }): {
  repo: LinkRepository;
  created: FakeCall[];
} {
  const created: FakeCall[] = [];
  let failuresLeft = options.failTimes;
  const taken = new Set(options.taken ?? []);

  const repo = {
    async findByCode(code: string) {
      return taken.has(code) ? ({ id: 'taken', code } as never) : null;
    },
    async create(code: string, targetUrl: string) {
      created.push({ code, targetUrl });
      if (failuresLeft > 0) {
        failuresLeft -= 1;
        const error = new Error('Unique constraint failed on the fields: (`code`)') as Error & {
          code: string;
        };
        error.code = 'P2002';
        throw error;
      }
      return { id: 'new', code, targetUrl, clicks: 0 } as never;
    },
    async registerVisit() {
      throw new Error('not used');
    },
    async list() {
      return [];
    },
    async count() {
      return 0;
    },
  } as unknown as LinkRepository;

  return { repo, created };
}

describe('short code allocation', () => {
  it('retries when the unique index rejects a code another request just took', async () => {
    const { repo, created } = fakeRepo({ failTimes: 2 });
    const service = new LinkService(repo);

    const link = await service.createLink('https://example.com/race');

    expect(link.code).toMatch(/^[a-zA-Z0-9]{7}$/);
    expect(created).toHaveLength(3);
    expect(created[2].code).toBe(link.code);
  });

  it('skips a code that is already taken before inserting', async () => {
    const { repo, created } = fakeRepo({ failTimes: 0, taken: [] });
    const service = new LinkService(repo);

    const link = await service.createLink('https://example.com/first');

    expect(created).toHaveLength(1);
    expect(link.targetUrl).toBe('https://example.com/first');
  });

  it('gives up with a 500 after five lost races', async () => {
    const { repo } = fakeRepo({ failTimes: 5 });
    const service = new LinkService(repo);

    await expect(service.createLink('https://example.com/unlucky')).rejects.toMatchObject({
      statusCode: 500,
      code: 'CODE_GENERATION_FAILED',
    });
  });

  it('does not retry an error that is not a unique violation', async () => {
    const repo = {
      async findByCode() {
        return null;
      },
      async create() {
        throw new Error('database is locked');
      },
    } as unknown as LinkRepository;
    const service = new LinkService(repo);

    await expect(service.createLink('https://example.com/broken')).rejects.toThrow('database is locked');
  });
});

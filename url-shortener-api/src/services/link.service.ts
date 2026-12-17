import { randomBytes } from 'crypto';
import { ShortLink } from '@prisma/client';
import { linkRepository, LinkRepository } from '../repositories/link.repository';
import { ApiError } from '../utils/apiError';

const ALPHABET = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 7;

/** A short code from the unambiguous alphabet (no 0/O/1/l/I). */
function generateCode(): string {
  return Array.from(randomBytes(CODE_LENGTH), (byte) => ALPHABET.charAt(byte % ALPHABET.length)).join('');
}

/** Prisma reports a unique index violation as P2002. */
function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: unknown }).code === 'P2002'
  );
}

function isExpired(link: ShortLink): boolean {
  return link.expiresAt !== null && link.expiresAt.getTime() <= Date.now();
}

export class LinkService {
  constructor(private repo: LinkRepository = linkRepository) {}

  async createLink(targetUrl: string, expiresAt: Date | null = null): Promise<ShortLink> {
    if (expiresAt && expiresAt.getTime() <= Date.now()) {
      throw new ApiError(400, 'INVALID_EXPIRY', 'expiresAt must be in the future');
    }
    let parsed: URL;
    try {
      parsed = new URL(targetUrl);
    } catch {
      throw new ApiError(400, 'INVALID_URL', 'targetUrl must be an absolute http or https URL');
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new ApiError(400, 'INVALID_URL', 'targetUrl must be an absolute http or https URL');
    }
    // A short link is public. Credentials baked into the URL would be handed to
    // anyone who follows it, and shown in the link list, so they are refused.
    if (parsed.username !== '' || parsed.password !== '') {
      throw new ApiError(
        400,
        'INVALID_URL',
        'targetUrl must not contain a username or password'
      );
    }

    // Collisions are unlikely but possible, so try a few times before giving up.
    // The lookup below cannot be trusted on its own: two requests can pick the
    // same free code at the same moment, and the unique index is what actually
    // decides. A rejected insert is a lost race, so it retries like a collision
    // instead of surfacing as a 500.
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const code = generateCode();
      const existing = await this.repo.findByCode(code);
      if (existing) continue;
      try {
        return await this.repo.create(code, parsed.toString(), expiresAt);
      } catch (error) {
        if (isUniqueConstraintError(error)) continue;
        throw error;
      }
    }

    throw new ApiError(500, 'CODE_GENERATION_FAILED', 'Could not allocate a unique short code');
  }

  /** Returns the link and records the visit. */
  async resolve(code: string): Promise<ShortLink> {
    const link = await this.repo.findByCode(code);
    if (!link) {
      throw new ApiError(404, 'LINK_NOT_FOUND', `No short link with code '${code}'`);
    }
    // An expired link is gone on purpose: 410 says so, and the click is not
    // counted because nobody reached the target.
    if (isExpired(link)) {
      throw new ApiError(410, 'LINK_EXPIRED', `The short link '${code}' has expired`);
    }
    return this.repo.registerVisit(link.id);
  }

  async getLink(code: string): Promise<ShortLink> {
    const link = await this.repo.findByCode(code);
    if (!link) {
      throw new ApiError(404, 'LINK_NOT_FOUND', `No short link with code '${code}'`);
    }
    return link;
  }

  async listLinks(limit = 20) {
    const [items, total] = await Promise.all([this.repo.list(limit), this.repo.count()]);
    return { items, total };
  }
}

export const linkService = new LinkService();

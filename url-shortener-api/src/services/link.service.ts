import { randomBytes } from 'crypto';
import { ShortLink } from '@prisma/client';
import { linkRepository, LinkRepository } from '../repositories/link.repository';
import { ApiError } from '../utils/apiError';

const ALPHABET = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 7;

const ALIAS_MIN = 3;
const ALIAS_MAX = 32;
const ALIAS_PATTERN = /^[A-Za-z0-9_-]+$/;

/**
 * Names a custom alias must not take: they are real routes, or they would let
 * a link pretend to be part of the API.
 */
const RESERVED_ALIASES = new Set([
  'api',
  'auth',
  'links',
  'health',
  'login',
  'register',
  'me',
  'mine',
  'admin',
  'static',
  'assets',
  'docs',
  'favicon.ico',
  'robots.txt',
  'sitemap.xml',
]);

export interface CreateLinkOptions {
  userId?: string | null;
  alias?: string | null;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
  hasMore: boolean;
}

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

function paginate<T>(items: T[], total: number, page: number, limit: number): Page<T> {
  return {
    items,
    total,
    page,
    limit,
    pages: Math.max(1, Math.ceil(total / limit)),
    hasMore: page * limit < total,
  };
}

export class LinkService {
  constructor(private repo: LinkRepository = linkRepository) {}

  async createLink(
    targetUrl: string,
    expiresAt: Date | null = null,
    options: CreateLinkOptions = {}
  ): Promise<ShortLink> {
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

    const userId = options.userId ?? null;
    const alias = options.alias?.trim() ?? '';

    if (alias !== '') {
      this.assertAliasIsUsable(alias);
      try {
        return await this.repo.create(alias, parsed.toString(), expiresAt, userId);
      } catch (error) {
        if (isUniqueConstraintError(error)) {
          throw new ApiError(409, 'ALIAS_TAKEN', `The alias '${alias}' is already in use`);
        }
        throw error;
      }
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
        return await this.repo.create(code, parsed.toString(), expiresAt, userId);
      } catch (error) {
        if (isUniqueConstraintError(error)) continue;
        throw error;
      }
    }

    throw new ApiError(500, 'CODE_GENERATION_FAILED', 'Could not allocate a unique short code');
  }

  private assertAliasIsUsable(alias: string): void {
    if (alias.length < ALIAS_MIN || alias.length > ALIAS_MAX) {
      throw new ApiError(
        400,
        'INVALID_ALIAS',
        `alias must be between ${ALIAS_MIN} and ${ALIAS_MAX} characters`
      );
    }
    if (!ALIAS_PATTERN.test(alias)) {
      throw new ApiError(400, 'INVALID_ALIAS', 'alias may only contain letters, digits, hyphens and underscores');
    }
    if (RESERVED_ALIASES.has(alias.toLowerCase())) {
      throw new ApiError(400, 'INVALID_ALIAS', `'${alias}' is reserved`);
    }
  }

  /**
   * The link, if it may still send anyone to its target. An expired link is
   * gone on purpose: 410 says so.
   */
  private async findLive(code: string): Promise<ShortLink> {
    const link = await this.repo.findByCode(code);
    if (!link) {
      throw new ApiError(404, 'LINK_NOT_FOUND', `No short link with code '${code}'`);
    }
    if (isExpired(link)) {
      throw new ApiError(410, 'LINK_EXPIRED', `The short link '${code}' has expired`);
    }
    return link;
  }

  /** Returns the link and records the visit. */
  async resolve(code: string): Promise<ShortLink> {
    const link = await this.findLive(code);
    return this.repo.registerVisit(link.id);
  }

  /**
   * The same answer as `resolve` without counting a visit, for the requests
   * that are not a person following the link (HEAD, sent by link previews,
   * uptime checks and crawlers). Expiry applies to those too: a HEAD used to
   * redirect to the target after the link had expired.
   */
  async resolveWithoutVisit(code: string): Promise<ShortLink> {
    return this.findLive(code);
  }

  async getLink(code: string): Promise<ShortLink> {
    const link = await this.repo.findByCode(code);
    if (!link) {
      throw new ApiError(404, 'LINK_NOT_FOUND', `No short link with code '${code}'`);
    }
    return link;
  }

  /**
   * The public gallery holds the links made without an account. A signed-in
   * user's links stay theirs and are read from listUserLinks.
   */
  async listLinks(page = 1, limit = 20): Promise<Page<ShortLink>> {
    const [items, total] = await Promise.all([
      this.repo.listPublicPage((page - 1) * limit, limit),
      this.repo.countPublic(),
    ]);
    return paginate(items, total, page, limit);
  }

  async listUserLinks(userId: string, page = 1, limit = 20): Promise<Page<ShortLink>> {
    const [items, total] = await Promise.all([
      this.repo.listByUser(userId, (page - 1) * limit, limit),
      this.repo.countByUser(userId),
    ]);
    return paginate(items, total, page, limit);
  }

  async deleteLink(code: string, userId: string): Promise<void> {
    const link = await this.repo.findByCode(code);
    if (!link) {
      throw new ApiError(404, 'LINK_NOT_FOUND', `No short link with code '${code}'`);
    }
    if (link.userId === null) {
      throw new ApiError(403, 'FORBIDDEN', 'That link was created without an account and cannot be deleted');
    }
    if (link.userId !== userId) {
      throw new ApiError(403, 'FORBIDDEN', 'That link belongs to another account');
    }
    await this.repo.deleteById(link.id);
  }
}

export const linkService = new LinkService();

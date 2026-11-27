import crypto from 'crypto';
import bcrypt from 'bcryptjs';

export function generateApiKey(): { rawKey: string; keyPrefix: string; keyHash: string } {
  const randomBuffer = crypto.randomBytes(24);
  const secretHex = randomBuffer.toString('hex'); // 48 chars
  const rawKey = `sk_live_${secretHex}`;
  const keyPrefix = rawKey.substring(0, 12);
  const keyHash = hashApiKey(rawKey);

  return { rawKey, keyPrefix, keyHash };
}

export function hashApiKey(rawKey: string): string {
  return crypto.createHash('sha256').update(rawKey).digest('hex');
}

export function generateRequestId(): string {
  const randomHex = crypto.randomBytes(12).toString('hex');
  return `req_${randomHex}`;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

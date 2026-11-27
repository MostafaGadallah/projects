import crypto from 'crypto';

export const generateTrackingNumber = (): string => {
  const randomHex = crypto.randomBytes(3).toString('hex').toUpperCase();
  const year = new Date().getFullYear();
  return `DEL-${year}-${randomHex}`;
};

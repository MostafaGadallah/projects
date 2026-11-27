import { URL } from 'url';

const PRIVATE_IP_REGEXES = [
  /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/, // Loopback IPv4
  /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/, // Private 10.x.x.x
  /^192\.168\.\d{1,3}\.\d{1,3}$/, // Private 192.168.x.x
  /^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/, // Private 172.16.x.x - 172.31.x.x
  /^169\.254\.\d{1,3}\.\d{1,3}$/, // Link-local AWS metadata 169.254.x.x
  /^0\.0\.0\.0$/,
  /^::1$/, // Loopback IPv6
  /^fe80:/i, // Link-local IPv6
  /^fc00:/i, // Unique local IPv6
];

export const isPrivateOrInternalHost = (hostname: string): boolean => {
  const lowerHost = hostname.toLowerCase();

  if (lowerHost === 'localhost' || lowerHost.endsWith('.local')) {
    return true;
  }

  for (const regex of PRIVATE_IP_REGEXES) {
    if (regex.test(lowerHost)) {
      return true;
    }
  }

  return false;
};

export const validateUrlSsrf = (urlString: string, allowPrivateIps = false): { isValid: boolean; error?: string } => {
  try {
    const parsed = new URL(urlString);

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { isValid: false, error: 'Only HTTP and HTTPS protocols are allowed' };
    }

    if (!allowPrivateIps && isPrivateOrInternalHost(parsed.hostname)) {
      return { isValid: false, error: 'Monitoring private or internal loopback IP addresses is disallowed for security' };
    }

    return { isValid: true };
  } catch {
    return { isValid: false, error: 'Invalid URL format' };
  }
};

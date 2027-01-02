import { URL } from 'url';
import { isIP } from 'net';
import { lookup } from 'dns/promises';

// Ranges that only exist inside a machine or a private network. An endpoint
// monitor that can be pointed at these is a way to reach the host's own
// services, so the check has to see through the ways a host can be written.
const PRIVATE_IPV4 = [
  /^0\./, // "this network", which includes 0.0.0.0
  /^10\./, // private
  /^127\./, // loopback
  /^169\.254\./, // link-local, where cloud metadata services live
  /^172\.(1[6-9]|2\d|3[0-1])\./, // private 172.16.0.0 - 172.31.255.255
  /^192\.0\.0\./, // IETF protocol assignments
  /^192\.168\./, // private
  /^198\.18\./, // benchmarking 198.18.0.0/15
  /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./, // carrier-grade NAT 100.64.0.0/10
  /^(22[4-9]|23\d|24\d|25[0-5])\./, // multicast and reserved 224.0.0.0 and up
];

const PRIVATE_IPV6 = [
  /^::$/, // unspecified
  /^::1$/, // loopback
  /^fe80:/, // link-local
  /^f[cd][0-9a-f]{2}:/, // unique local fc00::/7
  /^::ffff:/, // IPv4-mapped, e.g. ::ffff:7f00:1
];

const INTERNAL_SUFFIXES = ['.local', '.localhost', '.internal', '.home.arpa'];

/**
 * The URL parser keeps the brackets around an IPv6 literal and normalises
 * numeric IPv4 forms (http://2130706433/ becomes 127.0.0.1), so the hostname
 * is unwrapped and lower-cased before it is matched.
 */
export const isPrivateOrInternalHost = (hostname: string): boolean => {
  const host = hostname
    .trim()
    .toLowerCase()
    .replace(/^\[/, '')
    .replace(/\]$/, '')
    .replace(/\.$/, ''); // a trailing dot is the same name

  if (host.length === 0) {
    return true;
  }

  if (host === 'localhost' || INTERNAL_SUFFIXES.some((suffix) => host.endsWith(suffix))) {
    return true;
  }

  return PRIVATE_IPV4.some((pattern) => pattern.test(host)) || PRIVATE_IPV6.some((pattern) => pattern.test(host));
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

export type HostResolver = (hostname: string) => Promise<string[]>;

const resolveWithDns: HostResolver = async (hostname) => {
  const records = await lookup(hostname, { all: true, verbatim: true });
  return records.map((record) => record.address);
};

export interface HostGuardOptions {
  allowPrivateIps?: boolean;
  resolve?: HostResolver;
}

/**
 * A name is only as public as the addresses it answers with. A hostname on a
 * public domain can point at 127.0.0.1 or 169.254.169.254 and walk past the
 * literal-address check, so the name is resolved and every address it answers
 * with is judged. A name that does not resolve is left to the request itself,
 * which reports the DNS failure with the message it always has.
 */
export const assertPublicHost = async (
  urlString: string,
  { allowPrivateIps = false, resolve = resolveWithDns }: HostGuardOptions = {}
): Promise<{ isValid: boolean; error?: string }> => {
  const literalVerdict = validateUrlSsrf(urlString, allowPrivateIps);
  if (!literalVerdict.isValid || allowPrivateIps) {
    return literalVerdict;
  }

  const hostname = new URL(urlString).hostname.replace(/^\[/, '').replace(/\]$/, '');
  if (isIP(hostname) !== 0) {
    return literalVerdict;
  }

  let addresses: string[];
  try {
    addresses = await resolve(hostname);
  } catch {
    return literalVerdict;
  }

  const privateAddress = addresses.find((address) => isPrivateOrInternalHost(address));
  if (privateAddress) {
    return {
      isValid: false,
      error: `${hostname} resolves to ${privateAddress}, which is a private address`,
    };
  }

  return { isValid: true };
};

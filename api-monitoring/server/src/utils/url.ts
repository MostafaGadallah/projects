/**
 * The form two addresses are compared in. `https://Example.COM/status/` and
 * `https://example.com:443/status#top` are one target: the parser lower-cases
 * the host, drops the port the scheme already implies, and a fragment is never
 * sent to the server. Without this the duplicate guard compares raw strings, so
 * the same endpoint gets two monitors, two sets of checks and two alerts.
 */
export const canonicalEndpointUrl = (raw: string): string => {
  const parsed = new URL(raw.trim());
  parsed.hash = '';
  const path = parsed.pathname === '/' ? '' : parsed.pathname;
  return `${parsed.protocol}//${parsed.host}${path}${parsed.search}`;
};

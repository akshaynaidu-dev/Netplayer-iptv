import net from 'node:net';

export interface UrlValidationResult {
  valid: boolean;
  url?: URL;
  reason?: string;
}

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata',
  'instance-data',
]);

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const num = Number(part);
    if (num < 0 || num > 255) return null;
    value = (value << 8) | num;
  }
  return value >>> 0;
}

function inCidr4(ipInt: number, base: string, prefix: number): boolean {
  const baseInt = ipv4ToInt(base);
  if (baseInt === null) return false;
  const mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0;
  return (ipInt & mask) === (baseInt & mask);
}

/**
 * Returns true if an IPv4 or IPv6 address belongs to a loopback, private,
 * link-local, multicast, or otherwise non-public address range.
 */
export function isPrivateOrReservedIp(ipRaw: string): boolean {
  const ip = ipRaw.trim().toLowerCase();
  if (!ip) return true;

  // Handle IPv4-mapped IPv6 addresses like ::ffff:127.0.0.1 or ::ffff:7f00:1
  if (ip.startsWith('::ffff:')) {
    const tail = ip.slice(7);
    if (net.isIPv4(tail)) {
      return isPrivateOrReservedIp(tail);
    }
    const hexMatch = /^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(tail);
    if (hexMatch) {
      const hi = parseInt(hexMatch[1], 16);
      const lo = parseInt(hexMatch[2], 16);
      const mapped = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
      return isPrivateOrReservedIp(mapped);
    }
    return true;
  }

  if (net.isIPv4(ip)) {
    const ipInt = ipv4ToInt(ip);
    if (ipInt === null) return true;
    return (
      inCidr4(ipInt, '0.0.0.0', 8) ||       // "This" network
      inCidr4(ipInt, '10.0.0.0', 8) ||      // RFC1918 private
      inCidr4(ipInt, '100.64.0.0', 10) ||   // Carrier-grade NAT
      inCidr4(ipInt, '127.0.0.0', 8) ||     // Loopback
      inCidr4(ipInt, '169.254.0.0', 16) ||  // Link-local / Cloud metadata
      inCidr4(ipInt, '172.16.0.0', 12) ||   // RFC1918 private
      inCidr4(ipInt, '192.0.0.0', 24) ||    // IETF protocol assignments
      inCidr4(ipInt, '192.0.2.0', 24) ||    // TEST-NET-1
      inCidr4(ipInt, '192.168.0.0', 16) ||  // RFC1918 private
      inCidr4(ipInt, '198.18.0.0', 15) ||   // Benchmarking
      inCidr4(ipInt, '198.51.100.0', 24) || // TEST-NET-2
      inCidr4(ipInt, '203.0.113.0', 24) ||  // TEST-NET-3
      inCidr4(ipInt, '224.0.0.0', 4) ||     // Multicast
      inCidr4(ipInt, '240.0.0.0', 4)        // Reserved / Broadcast
    );
  }

  if (net.isIPv6(ip)) {
    if (ip === '::' || ip === '::1') return true;
    const firstHextetStr = ip.split(':')[0] || '0';
    const firstHextet = parseInt(firstHextetStr, 16);
    if (Number.isNaN(firstHextet)) return true;
    // fc00::/7 (Unique local), fe80::/10 (Link-local), ff00::/8 (Multicast)
    if ((firstHextet & 0xfe00) === 0xfc00) return true;
    if ((firstHextet & 0xffc0) === 0xfe80) return true;
    if ((firstHextet & 0xff00) === 0xff00) return true;
    // 2001:db8::/32 documentation
    if (ip.startsWith('2001:db8:')) return true;
    return false;
  }

  return true;
}

/**
 * Validates that a user-provided remote playlist URL is safe to fetch from
 * the backend proxy (strict http/https, no embedded credentials, no private hosts).
 */
export function validateExternalPlaylistUrl(rawUrl: string): UrlValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, reason: 'Please enter a playlist URL.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: 'That does not look like a valid URL.' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { valid: false, reason: 'Only http:// and https:// playlist URLs are allowed.' };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, reason: 'URLs with embedded credentials are not permitted.' };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!hostname) {
    return { valid: false, reason: 'URL is missing a hostname.' };
  }

  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.localhost')
  ) {
    return { valid: false, reason: 'Local and internal network addresses are blocked.' };
  }

  if (net.isIP(hostname) && isPrivateOrReservedIp(hostname)) {
    return { valid: false, reason: 'Private or reserved IP addresses are blocked.' };
  }

  return { valid: true, url: parsed };
}

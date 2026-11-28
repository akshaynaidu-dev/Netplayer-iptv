import test from 'node:test';
import assert from 'node:assert/strict';
import { isPrivateOrReservedIp, validateExternalPlaylistUrl } from './urlGuard';

test('isPrivateOrReservedIp blocks loopback, RFC1918, cloud metadata, and IPv6 private ranges', () => {
  assert.equal(isPrivateOrReservedIp('127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('10.0.0.5'), true);
  assert.equal(isPrivateOrReservedIp('172.16.4.1'), true);
  assert.equal(isPrivateOrReservedIp('192.168.1.10'), true);
  assert.equal(isPrivateOrReservedIp('169.254.169.254'), true);
  assert.equal(isPrivateOrReservedIp('::1'), true);
  assert.equal(isPrivateOrReservedIp('::ffff:127.0.0.1'), true);
  assert.equal(isPrivateOrReservedIp('fc00::1'), true);
  assert.equal(isPrivateOrReservedIp('fe80::1'), true);

  assert.equal(isPrivateOrReservedIp('8.8.8.8'), false);
  assert.equal(isPrivateOrReservedIp('1.1.1.1'), false);
  assert.equal(isPrivateOrReservedIp('140.82.121.4'), false);
});

test('validateExternalPlaylistUrl rejects localhost, private IPs, credentials, and non-http schemes', () => {
  assert.equal(validateExternalPlaylistUrl('http://localhost:3000/test.m3u').valid, false);
  assert.equal(validateExternalPlaylistUrl('http://169.254.169.254/latest/meta-data').valid, false);
  assert.equal(validateExternalPlaylistUrl('http://192.168.0.1/playlist.m3u').valid, false);
  assert.equal(validateExternalPlaylistUrl('https://user:pass@example.com/list.m3u').valid, false);
  assert.equal(validateExternalPlaylistUrl('file:///etc/passwd').valid, false);
  assert.equal(validateExternalPlaylistUrl('https://iptv-org.github.io/iptv/categories/news.m3u').valid, true);
});

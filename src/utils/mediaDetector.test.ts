import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectMediaSource,
  formatBitrate,
  formatDuration,
  formatMinutesAsClock,
  getYouTubeId,
} from './mediaDetector';

test('getYouTubeId extracts valid 11-character IDs across YouTube URL variants', () => {
  assert.equal(getYouTubeId(new URL('https://www.youtube.com/watch?v=dQw4w9WgXcQ')), 'dQw4w9WgXcQ');
  assert.equal(getYouTubeId(new URL('https://youtu.be/aqz-KE-bpKQ?si=123')), 'aqz-KE-bpKQ');
  assert.equal(getYouTubeId(new URL('https://youtube.com/live/jfKfPfyJRdk')), 'jfKfPfyJRdk');
  assert.equal(getYouTubeId(new URL('https://m.youtube.com/shorts/AbCdEf12345')), 'AbCdEf12345');
  assert.equal(getYouTubeId(new URL('https://example.com/watch?v=dQw4w9WgXcQ')), null);
});

test('detectMediaSource classifies HLS, M3U playlists, YouTube, audio, and direct video', () => {
  assert.equal(detectMediaSource('https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8').kind, 'hls');
  assert.equal(detectMediaSource('https://iptv-org.github.io/iptv/index.m3u').kind, 'playlist');
  assert.equal(detectMediaSource('https://youtu.be/aqz-KE-bpKQ').kind, 'youtube');
  assert.equal(detectMediaSource('https://example.com/track.flac').kind, 'audio');
  assert.equal(detectMediaSource('https://example.com/movie.mp4').kind, 'video');
});

test('detectMediaSource rejects empty, malformed, and insecure URLs when https is required', () => {
  assert.equal(detectMediaSource('').kind, 'invalid');
  assert.equal(detectMediaSource('not a url').kind, 'invalid');
  assert.equal(detectMediaSource('http://example.com/live.m3u8', false).kind, 'invalid');
  assert.equal(detectMediaSource('http://example.com/live.m3u8', true).kind, 'hls');
  assert.equal(detectMediaSource('javascript:alert(1)', true).kind, 'invalid');
});

test('formatting helpers return clean tabular clock, duration, and bitrate strings', () => {
  assert.equal(formatDuration(65), '01:05');
  assert.equal(formatDuration(3661), '1:01:01');
  assert.equal(formatMinutesAsClock(18 * 60 + 5), '18:05');
  assert.equal(formatBitrate(4_500_000), '4.5 Mbps');
  assert.equal(formatBitrate(128_000), '128 kbps');
});

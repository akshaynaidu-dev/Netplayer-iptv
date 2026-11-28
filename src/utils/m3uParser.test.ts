import test from 'node:test';
import assert from 'node:assert/strict';
import { exportM3U, isSafeMediaUrl, normalizeCategory, parseM3U } from './m3uParser';

test('parseM3U extracts extended EXTINF attributes, channel numbers, and group titles', () => {
  const sample = `#EXTM3U
#EXTINF:-1 tvg-id="news.one" tvg-chno="042" tvg-name="World News" tvg-logo="https://example.com/logo.png" group-title="news" tvg-country="UK" tvg-language="English",World News 1080p
https://streams.example.com/world/index.m3u8
#EXTINF:-1 group-title="movies",Indie Cinema, Director Cut
https://streams.example.com/cinema/master.m3u8`;

  const result = parseM3U(sample);
  assert.equal(result.skippedCount, 0);
  assert.equal(result.channels.length, 2);

  assert.equal(result.channels[0].number, '042');
  assert.equal(result.channels[0].name, 'World News 1080p');
  assert.equal(result.channels[0].category, 'News');
  assert.equal(result.channels[0].country, 'UK');
  assert.equal(result.channels[0].language, 'English');
  assert.equal(result.channels[0].resolution, '1080p');
  assert.equal(result.channels[0].tvgId, 'news.one');

  assert.equal(result.channels[1].name, 'Director Cut');
  assert.equal(result.channels[1].category, 'Cinema');
});

test('parseM3U blocks unsafe URL schemes and deduplicates repeated stream URLs', () => {
  const sample = `#EXTM3U
#EXTINF:-1,Bad XSS Stream
javascript:alert(1)
#EXTINF:-1,Valid Channel
https://streams.example.com/live.m3u8
#EXTINF:-1,Duplicate Channel
https://streams.example.com/live.m3u8
#EXTINF:-1,Data URI Attempt
data:text/html,<script>alert(1)</script>`;

  const result = parseM3U(sample);
  assert.equal(result.channels.length, 1);
  assert.equal(result.channels[0].name, 'Valid Channel');
  assert.equal(result.skippedCount, 3);
});

test('parseM3U respects #EXTGRP fallback and round-trips through exportM3U', () => {
  const sample = `#EXTM3U
#EXTINF:-1,Orbital Feed
#EXTGRP:science
https://streams.example.com/orbital.m3u8`;

  const parsed = parseM3U(sample);
  assert.equal(parsed.channels.length, 1);
  assert.equal(parsed.channels[0].category, 'Science');

  const exported = exportM3U(parsed.channels);
  assert.match(exported, /^#EXTM3U/);
  assert.match(exported, /group-title="Science"/);

  const reparsed = parseM3U(exported);
  assert.equal(reparsed.channels.length, 1);
  assert.equal(reparsed.channels[0].name, 'Orbital Feed');
  assert.equal(reparsed.channels[0].url, 'https://streams.example.com/orbital.m3u8');
});

test('isSafeMediaUrl and normalizeCategory validate inputs properly', () => {
  assert.equal(isSafeMediaUrl('https://example.com/live.m3u8'), true);
  assert.equal(isSafeMediaUrl('http://example.com/live.m3u8'), true);
  assert.equal(isSafeMediaUrl('javascript:void(0)'), false);
  assert.equal(isSafeMediaUrl('ftp://example.com/video.mp4'), false);
  assert.equal(normalizeCategory('sports'), 'Sports');
  assert.equal(normalizeCategory(''), 'General');
});

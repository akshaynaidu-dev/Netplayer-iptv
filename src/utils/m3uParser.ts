import type { Channel } from '../types/iptv';

const CATEGORY_MAP: Record<string, string> = {
  news: 'News',
  world: 'News',
  business: 'News',
  movies: 'Cinema',
  cinema: 'Cinema',
  film: 'Cinema',
  entertainment: 'Cinema',
  science: 'Science',
  tech: 'Science',
  education: 'Science',
  sports: 'Sports',
  sport: 'Sports',
  documentary: 'Documentary',
  nature: 'Documentary',
  travel: 'Documentary',
  music: 'Music',
  radio: 'Music',
  kids: 'Kids',
  animation: 'Kids',
};

export function isSafeMediaUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function normalizeCategory(raw?: string): string {
  if (!raw || !raw.trim()) return 'General';
  const cleaned = raw.trim();
  const key = cleaned.toLowerCase();
  if (CATEGORY_MAP[key]) return CATEGORY_MAP[key];
  // Title-case unknown group names cleanly
  return cleaned
    .split(/[;\/,|]/)[0]
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase()) || 'General';
}

export function makeMonogram(name: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'TV';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function hashHue(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 360;
  }
  // Keep station monogram hues in a refined broadcast slate/teal/indigo/amber range
  const paletteHues = [168, 192, 212, 228, 152, 34, 260, 180];
  return paletteHues[Math.abs(hash) % paletteHues.length];
}

function extractAttributes(extinfLine: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex = /([a-zA-Z0-9_-]+)="([^"]*)"/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(extinfLine)) !== null) {
    attrs[match[1].toLowerCase()] = match[2].trim();
  }
  return attrs;
}

function extractTitle(extinfLine: string): string {
  // Find the last comma outside of quoted attribute values
  let inQuotes = false;
  let lastComma = -1;
  for (let i = 0; i < extinfLine.length; i++) {
    const ch = extinfLine[i];
    if (ch === '"') inQuotes = !inQuotes;
    else if (ch === ',' && !inQuotes) lastComma = i;
  }
  if (lastComma === -1) return '';
  return extinfLine.slice(lastComma + 1).trim();
}

function detectResolutionFromName(name: string): string | undefined {
  if (/\b(4K|UHD|2160p)\b/i.test(name)) return '4K UHD';
  if (/\b(1080p|FHD)\b/i.test(name)) return '1080p';
  if (/\b(720p|HD)\b/i.test(name)) return '720p HD';
  if (/\b(SD|480p)\b/i.test(name)) return 'SD';
  return undefined;
}

export interface M3UParseResult {
  channels: Channel[];
  skippedCount: number;
}

/**
 * Parses standard and extended M3U / M3U8 IPTV playlist content into
 * structured, sanitized Channel records.
 */
export function parseM3U(rawContent: string, startChannelNumber = 1): M3UParseResult {
  const lines = rawContent.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const channels: Channel[] = [];
  const seenUrls = new Set<string>();
  let skippedCount = 0;

  let pendingMeta: {
    name?: string;
    category?: string;
    tvgId?: string;
    logoUrl?: string;
    country?: string;
    language?: string;
    channelNum?: string;
  } | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('#EXTM3U')) {
      continue;
    }

    if (line.startsWith('#EXTINF:')) {
      const attrs = extractAttributes(line);
      const titleFromComma = extractTitle(line);
      const name = titleFromComma || attrs['tvg-name'] || 'Untitled Channel';
      const logoCandidate = attrs['tvg-logo'];
      pendingMeta = {
        name,
        category: attrs['group-title'] ? normalizeCategory(attrs['group-title']) : undefined,
        tvgId: attrs['tvg-id'] || undefined,
        logoUrl: logoCandidate && isSafeMediaUrl(logoCandidate) ? logoCandidate : undefined,
        country: attrs['tvg-country'] || undefined,
        language: attrs['tvg-language'] || undefined,
        channelNum: attrs['tvg-chno'] || attrs['channel-id'] || undefined,
      };
      continue;
    }

    if (line.startsWith('#EXTGRP:')) {
      const grp = line.slice('#EXTGRP:'.length).trim();
      if (grp) {
        pendingMeta = { ...(pendingMeta ?? {}), category: normalizeCategory(grp) };
      }
      continue;
    }

    if (line.startsWith('#')) {
      continue;
    }

    // Stream URL line
    if (!isSafeMediaUrl(line)) {
      skippedCount += 1;
      pendingMeta = null;
      continue;
    }

    if (seenUrls.has(line)) {
      skippedCount += 1;
      pendingMeta = null;
      continue;
    }
    seenUrls.add(line);

    const index = startChannelNumber + channels.length;
    const rawName = pendingMeta?.name || deriveNameFromUrl(line, index);
    const numStr = pendingMeta?.channelNum
      ? String(pendingMeta.channelNum).padStart(3, '0')
      : String(index).padStart(3, '0');

    const resolution = detectResolutionFromName(rawName) || (line.includes('.m3u8') ? 'HLS Adaptive' : 'HD');

    channels.push({
      id: `ch-${index}-${slugify(rawName)}`,
      number: numStr,
      name: rawName,
      url: line,
      category: pendingMeta?.category || 'General',
      country: pendingMeta?.country,
      language: pendingMeta?.language,
      resolution,
      tvgId: pendingMeta?.tvgId,
      logoUrl: pendingMeta?.logoUrl,
      monogram: makeMonogram(rawName),
      accentHue: hashHue(rawName),
      isLive: true,
    });

    pendingMeta = null;
  }

  return { channels, skippedCount };
}

function deriveNameFromUrl(urlStr: string, index: number): string {
  try {
    const parsed = new URL(urlStr);
    const segment = parsed.pathname.split('/').filter(Boolean).pop() || '';
    const base = segment.replace(/\.(m3u8|m3u|mp4|webm|mp3|aac)$/i, '').replace(/[-_]+/g, ' ').trim();
    if (base && base.length >= 2) {
      return base.replace(/\b\w/g, (c) => c.toUpperCase());
    }
    return `Channel ${index}`;
  } catch {
    return `Channel ${index}`;
  }
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 24) || 'stream'
  );
}

function escapeAttr(val: string): string {
  return val.replace(/"/g, "'").replace(/[\r\n]+/g, ' ').trim();
}

/**
 * Serializes an array of Channels back to a standards-compliant Extended M3U playlist.
 */
export function exportM3U(channels: Channel[]): string {
  const lines: string[] = ['#EXTM3U'];
  for (const ch of channels) {
    const attrs: string[] = [];
    if (ch.tvgId) attrs.push(`tvg-id="${escapeAttr(ch.tvgId)}"`);
    attrs.push(`tvg-chno="${escapeAttr(ch.number)}"`);
    attrs.push(`tvg-name="${escapeAttr(ch.name)}"`);
    if (ch.logoUrl && isSafeMediaUrl(ch.logoUrl)) {
      attrs.push(`tvg-logo="${escapeAttr(ch.logoUrl)}"`);
    }
    attrs.push(`group-title="${escapeAttr(ch.category)}"`);
    if (ch.country) attrs.push(`tvg-country="${escapeAttr(ch.country)}"`);
    if (ch.language) attrs.push(`tvg-language="${escapeAttr(ch.language)}"`);

    lines.push(`#EXTINF:-1 ${attrs.join(' ')},${ch.name.replace(/[\r\n]+/g, ' ')}`);
    lines.push(ch.url);
  }
  return lines.join('\n') + '\n';
}

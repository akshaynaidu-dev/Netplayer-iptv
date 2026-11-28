import type { MediaSourceKind } from '../types/iptv';

export const AUDIO_EXTENSIONS = new Set(['mp3', 'm4a', 'aac', 'ogg', 'wav', 'flac', 'opus']);
export const VIDEO_EXTENSIONS = new Set(['mp4', 'webm', 'mov', 'mkv', 'ogv', 'm4v']);

export interface DetectedMedia {
  kind: MediaSourceKind;
  url: string;
  youtubeId?: string;
  error?: string;
}

/**
 * Extracts an 11-character YouTube video ID from standard watch, youtu.be,
 * embed, shorts, or live URLs (preserved & upgraded from original NetPlayer).
 */
export function getYouTubeId(url: URL): string | null {
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  let id: string | null = null;

  if (host === 'youtu.be') {
    id = url.pathname.slice(1).split('/')[0] || null;
  } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
    if (url.pathname === '/watch') {
      id = url.searchParams.get('v');
    } else {
      const parts = url.pathname.split('/');
      if (['embed', 'shorts', 'live'].includes(parts[1])) {
        id = parts[2] || null;
      }
    }
  }

  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}

/**
 * Validates and classifies a user-provided media link for playback or playlist import.
 */
export function detectMediaSource(rawInput: string, allowHttp = false): DetectedMedia {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { kind: 'invalid', url: '', error: 'Please paste a media or playlist URL.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { kind: 'invalid', url: trimmed, error: "That doesn't look like a valid link." };
  }

  const allowedProtocols = allowHttp ? ['https:', 'http:'] : ['https:'];
  if (!allowedProtocols.includes(parsed.protocol)) {
    return {
      kind: 'invalid',
      url: parsed.href,
      error: allowHttp
        ? 'Only http:// and https:// stream links are supported.'
        : 'Only secure https:// links can play directly in the browser.',
    };
  }

  const ytId = getYouTubeId(parsed);
  if (ytId) {
    return { kind: 'youtube', url: parsed.href, youtubeId: ytId };
  }

  const pathname = parsed.pathname.toLowerCase();
  const ext = pathname.includes('.') ? pathname.split('.').pop() || '' : '';

  if (ext === 'm3u8' || pathname.includes('.m3u8')) {
    return { kind: 'hls', url: parsed.href };
  }

  if (ext === 'm3u') {
    return { kind: 'playlist', url: parsed.href };
  }

  if (AUDIO_EXTENSIONS.has(ext) || parsed.hostname.includes('somafm.com') || parsed.pathname.includes('/stream')) {
    if (AUDIO_EXTENSIONS.has(ext) || parsed.hostname.includes('somafm.com')) {
      return { kind: 'audio', url: parsed.href };
    }
  }

  if (VIDEO_EXTENSIONS.has(ext)) {
    return { kind: 'video', url: parsed.href };
  }

  // Fallback to video (many IPTV/HLS endpoints omit extension or use query tokens)
  if (parsed.searchParams.get('format') === 'm3u8' || parsed.href.toLowerCase().includes('m3u8')) {
    return { kind: 'hls', url: parsed.href };
  }

  return { kind: 'video', url: parsed.href };
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return `${hrs}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export function formatMinutesAsClock(totalMinutes: number): string {
  const normalized = ((Math.floor(totalMinutes) % 1440) + 1440) % 1440;
  const hrs = Math.floor(normalized / 60);
  const mins = normalized % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function formatBitrate(bps?: number): string {
  if (!bps || !Number.isFinite(bps) || bps <= 0) return '';
  if (bps >= 1_000_000) {
    return `${(bps / 1_000_000).toFixed(1)} Mbps`;
  }
  return `${Math.round(bps / 1000)} kbps`;
}

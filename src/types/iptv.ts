export type MediaSourceKind = 'hls' | 'youtube' | 'video' | 'audio' | 'playlist' | 'invalid';

export type AppView = 'live' | 'guide' | 'direct' | 'playlists';

export type ThemeMode = 'dark' | 'light';

export type AspectRatioMode = 'contain' | 'cover' | '16:9' | '4:3';

export interface Channel {
  id: string;
  number: string;
  name: string;
  url: string;
  category: string;
  country?: string;
  language?: string;
  resolution?: string;
  tvgId?: string;
  logoUrl?: string;
  artworkUrl?: string;
  monogram: string;
  accentHue: number;
  isLive?: boolean;
  mediaKind?: MediaSourceKind;
  description?: string;
}

export interface EpgProgram {
  id: string;
  channelId: string;
  title: string;
  description: string;
  category: string;
  startMinutes: number; // minutes from midnight (0..1440)
  endMinutes: number;   // minutes from midnight (0..1440+)
}

export interface PlaylistSource {
  id: string;
  name: string;
  sourceType: 'curated' | 'url' | 'file' | 'paste' | 'manual';
  sourceUrl?: string;
  createdAt: string;
  channels: Channel[];
}

export interface DirectHistoryItem {
  id: string;
  title: string;
  url: string;
  kind: MediaSourceKind;
  playedAt: string;
}

export interface QualityLevel {
  index: number; // -1 for Auto
  label: string;
  height?: number;
  bitrate?: number;
}

export interface AudioTrackOption {
  index: number;
  name: string;
  lang?: string;
}

export interface SubtitleTrackOption {
  index: number; // -1 for Off
  name: string;
  lang?: string;
}

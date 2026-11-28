import type { Channel, EpgProgram, PlaylistSource } from '../types/iptv';

export const STUDIO_BACKDROP_URL =
  '/src/assets/images/studio_broadcast_backdrop_1795829909361.jpg';
export const CINEMA_STILL_URL =
  '/src/assets/images/channel_cinema_still_1795829910904.jpg';
export const SCIENCE_COSMOS_URL =
  '/src/assets/images/channel_science_cosmos_1795829910990.jpg';
export const NEWSROOM_STILL_URL =
  '/src/assets/images/channel_global_newsroom_1795829913868.jpg';

export const CURATED_CHANNELS: Channel[] = [
  {
    id: 'ch-001-global-desk',
    number: '001',
    name: 'Meridian World News',
    url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    category: 'News',
    country: 'INT',
    language: 'English',
    resolution: '1080p HLS',
    tvgId: 'meridian.news',
    artworkUrl: NEWSROOM_STILL_URL,
    monogram: 'MN',
    accentHue: 196,
    isLive: true,
    mediaKind: 'hls',
    description: 'Continuous international headlines, market briefings, and studio roundtables.',
  },
  {
    id: 'ch-002-arthouse-one',
    number: '002',
    name: 'Arthouse Cinema HD',
    url: 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
    category: 'Cinema',
    country: 'US',
    language: 'English',
    resolution: '1080p Adaptive',
    tvgId: 'arthouse.cinema',
    artworkUrl: CINEMA_STILL_URL,
    monogram: 'AC',
    accentHue: 168,
    isLive: true,
    mediaKind: 'hls',
    description: 'Curated open-cinema showcases, independent features, and director restorations.',
  },
  {
    id: 'ch-003-orbital-science',
    number: '003',
    name: 'Orbital Science TV',
    url: 'https://storage.googleapis.com/shaka-demo-assets/angel-one-hls/hls.m3u8',
    category: 'Science',
    country: 'INT',
    language: 'Multi-Audio',
    resolution: '1080p Multi-Track',
    tvgId: 'orbital.science',
    artworkUrl: SCIENCE_COSMOS_URL,
    monogram: 'OS',
    accentHue: 214,
    isLive: true,
    mediaKind: 'hls',
    description: 'Aerospace briefings, planetary telemetry documentaries, and multi-language audio feeds.',
  },
  {
    id: 'ch-004-sintel-premiere',
    number: '004',
    name: 'Premiere Cinema 4K',
    url: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8',
    category: 'Cinema',
    country: 'NL',
    language: 'Multi-Audio',
    resolution: '1080p Multi-Track',
    tvgId: 'premiere.cinema',
    artworkUrl: CINEMA_STILL_URL,
    monogram: 'PC',
    accentHue: 175,
    isLive: true,
    mediaKind: 'hls',
    description: 'High-bitrate animation and feature cinema with selectable audio and subtitle tracks.',
  },
  {
    id: 'ch-005-steel-scifi',
    number: '005',
    name: 'Vanguard Sci-Fi',
    url: 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
    category: 'Cinema',
    country: 'EU',
    language: 'English',
    resolution: '1080p HLS',
    tvgId: 'vanguard.scifi',
    artworkUrl: STUDIO_BACKDROP_URL,
    monogram: 'VS',
    accentHue: 224,
    isLive: true,
    mediaKind: 'hls',
    description: 'Speculative fiction shorts, VFX breakdowns, and midnight sci-fi marathons.',
  },
  {
    id: 'ch-006-studio-calibration',
    number: '006',
    name: 'Broadcast Reference HD',
    url: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8',
    category: 'Science',
    country: 'US',
    language: 'Multi-Audio',
    resolution: '1080p fMP4',
    tvgId: 'broadcast.ref',
    artworkUrl: STUDIO_BACKDROP_URL,
    monogram: 'BR',
    accentHue: 188,
    isLive: true,
    mediaKind: 'hls',
    description: 'Low-latency fMP4 reference broadcast with adaptive ladder switching and closed captions.',
  },
  {
    id: 'ch-007-apex-sports',
    number: '007',
    name: 'Apex Arena Live',
    url: 'https://test-streams.mux.dev/pts_shift/master.m3u8',
    category: 'Sports',
    country: 'UK',
    language: 'English',
    resolution: '1080p 60fps',
    tvgId: 'apex.sports',
    artworkUrl: STUDIO_BACKDROP_URL,
    monogram: 'AA',
    accentHue: 34,
    isLive: true,
    mediaKind: 'hls',
    description: 'Motorsport coverage, trackside highlights, and tactical match analysis.',
  },
  {
    id: 'ch-008-horizon-doc',
    number: '008',
    name: 'Horizon Documentary',
    url: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/bipbop_16x9/bipbop_16x9_variant.m3u8',
    category: 'Documentary',
    country: 'INT',
    language: 'English',
    resolution: '720p HLS',
    tvgId: 'horizon.doc',
    artworkUrl: SCIENCE_COSMOS_URL,
    monogram: 'HD',
    accentHue: 152,
    isLive: true,
    mediaKind: 'hls',
    description: 'Long-form natural history, architectural design studies, and maritime expeditions.',
  },
  {
    id: 'ch-009-pacific-news',
    number: '009',
    name: 'Pacific Business Wire',
    url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    category: 'News',
    country: 'SG',
    language: 'English',
    resolution: '1080p HLS',
    tvgId: 'pacific.wire',
    artworkUrl: NEWSROOM_STILL_URL,
    monogram: 'PB',
    accentHue: 204,
    isLive: true,
    mediaKind: 'hls',
    description: 'Asia-Pacific equities, energy logistics, and industrial policy coverage.',
  },
  {
    id: 'ch-010-elephants-vod',
    number: '010',
    name: 'Open Studio Archive',
    url: 'https://storage.googleapis.com/shaka-demo-assets/angel-one-hls/hls.m3u8',
    category: 'Documentary',
    country: 'NL',
    language: 'Multi-Audio',
    resolution: '1080p HLS',
    tvgId: 'open.archive',
    artworkUrl: CINEMA_STILL_URL,
    monogram: 'OA',
    accentHue: 248,
    isLive: false,
    mediaKind: 'hls',
    description: 'Curated open-archive screening with selectable multi-language audio tracks.',
  },
  {
    id: 'ch-011-action-reel',
    number: '011',
    name: 'Velocity Sports Reel',
    url: 'https://test-streams.mux.dev/pts_shift/master.m3u8',
    category: 'Sports',
    country: 'US',
    language: 'English',
    resolution: '1080p HLS',
    tvgId: 'velocity.sports',
    artworkUrl: STUDIO_BACKDROP_URL,
    monogram: 'VR',
    accentHue: 28,
    isLive: false,
    mediaKind: 'hls',
    description: 'Short-form athletic highlights and high-frame-rate broadcast reels.',
  },
  {
    id: 'ch-012-groove-fm',
    number: '012',
    name: 'Groove Salad Radio',
    url: 'https://ice1.somafm.com/groovesalad-128-mp3',
    category: 'Music',
    country: 'US',
    language: 'Instrumental',
    resolution: '128 kbps MP3',
    tvgId: 'somafm.groovesalad',
    artworkUrl: STUDIO_BACKDROP_URL,
    monogram: 'GS',
    accentHue: 164,
    isLive: true,
    mediaKind: 'audio',
    description: 'Commercial-free downtempo ambient and chilled electronic broadcast radio.',
  },
  {
    id: 'ch-013-drone-fm',
    number: '013',
    name: 'Deep Space Ambient FM',
    url: 'https://ice1.somafm.com/dronezone-128-mp3',
    category: 'Music',
    country: 'US',
    language: 'Instrumental',
    resolution: '128 kbps MP3',
    tvgId: 'somafm.dronezone',
    artworkUrl: SCIENCE_COSMOS_URL,
    monogram: 'DS',
    accentHue: 218,
    isLive: true,
    mediaKind: 'audio',
    description: 'Atmospheric textures and minimal soundscapes broadcasting 24/7.',
  },
];

export const CURATED_PLAYLIST: PlaylistSource = {
  id: 'playlist-curated-starter',
  name: 'NetPlayer Curated Lineup',
  sourceType: 'curated',
  createdAt: '2026-01-01T00:00:00.000Z',
  channels: CURATED_CHANNELS,
};

export const GITHUB_INDIA_IPTV_PRESET = {
  id: 'github-iptv-org-india',
  title: 'India Free IPTV',
  playlistName: 'India Free IPTV (GitHub)',
  sourceLabel: 'GitHub · iptv-org · All Categories',
  url: 'https://iptv-org.github.io/iptv/countries/in.m3u',
} as const;

export const SAMPLE_M3U_SNIPPET = `#EXTM3U
#EXTINF:-1 tvg-chno="101" tvg-name="Mux Adaptive Showcase" group-title="Cinema" tvg-country="US" tvg-language="English",Mux Adaptive Showcase HD
https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8
#EXTINF:-1 tvg-chno="102" tvg-name="Apple Reference fMP4" group-title="Science" tvg-country="US" tvg-language="Multi-Audio",Apple Reference Broadcast
https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8
#EXTINF:-1 tvg-chno="103" tvg-name="SomaFM Groove Salad" group-title="Music" tvg-country="US" tvg-language="Instrumental",Groove Salad Radio
https://ice1.somafm.com/groovesalad-128-mp3`;

const SCHEDULE_TEMPLATES: Record<string, Array<{ title: string; description: string; duration: number }>> = {
  News: [
    { title: 'Global Desk Live', description: 'Breaking international headlines and correspondent reports.', duration: 60 },
    { title: 'Markets & Trade Closing Bell', description: 'Equities, commodities, and central bank commentary.', duration: 45 },
    { title: 'Geopolitics Briefing', description: 'In-depth interviews with regional policy analysts.', duration: 45 },
    { title: 'Nightly World Edition', description: 'Comprehensive wrap-up of the day across five continents.', duration: 60 },
  ],
  Cinema: [
    { title: 'Director’s Cut: Open Cinema', description: 'Restored independent feature presented in wide aspect ratio.', duration: 90 },
    { title: 'Festival Shorts Anthology', description: 'Award-winning animated and live-action short films.', duration: 45 },
    { title: 'Cinematography Masterclass', description: 'Lighting, lenses, and color grading with studio veterans.', duration: 45 },
    { title: 'Late Night Arthouse Feature', description: 'Uninterrupted evening screening with original audio.', duration: 90 },
  ],
  Science: [
    { title: 'Low Earth Orbit Live Desk', description: 'Orbital station observations and Earth climate telemetry.', duration: 60 },
    { title: 'Quantum & Computing Frontiers', description: 'Inside next-generation photonics and semiconductor labs.', duration: 45 },
    { title: 'Deep Ocean Mapping', description: 'Autonomous submersibles surveying hydrothermal ridges.', duration: 60 },
    { title: 'Astrophysics Today', description: 'New spectrographic findings from orbital observatories.', duration: 45 },
  ],
  Sports: [
    { title: 'Trackside Warmup & Telemetry', description: 'Live paddock reports and qualifying lap breakdowns.', duration: 45 },
    { title: 'Championship Matchday Live', description: 'Full-field coverage with tactical camera angles.', duration: 90 },
    { title: 'Post-Match Studio Analysis', description: 'Coaches and analysts review decisive plays and data.', duration: 45 },
    { title: 'Endurance Motorsport Highlights', description: 'Extended recap of international touring circuits.', duration: 60 },
  ],
  Documentary: [
    { title: 'Architectural Monographs', description: 'Modern brutalist and timber civic landmarks around the globe.', duration: 60 },
    { title: 'Pacific Trade Routes', description: 'Aboard container vessels crossing the northern shipping lanes.', duration: 60 },
    { title: 'Sound & Cinema Heritage', description: 'Preserving analog magnetic tape and film archives.', duration: 45 },
    { title: 'Alpine Weather Stations', description: 'Meteorologists stationed year-round at 3,500 meters.', duration: 45 },
  ],
  Music: [
    { title: 'Studio Sessions: Downtempo', description: 'Continuous ambient electronics and analog synth mixes.', duration: 90 },
    { title: 'Late Afternoon Vinyl Set', description: 'Curated jazz-electronic and acoustic instrumentals.', duration: 60 },
    { title: 'Nocturne Soundscapes', description: 'Minimalist atmospheric broadcasts for focus and listening.', duration: 90 },
  ],
  General: [
    { title: 'Live Broadcast Feed', description: 'Continuous streaming transmission.', duration: 60 },
    { title: 'Featured Studio Presentation', description: 'Scheduled special programming block.', duration: 60 },
    { title: 'Evening Showcase', description: 'Curated live broadcast selection.', duration: 60 },
  ],
};

/**
 * Generates deterministic EPG schedule blocks anchored cleanly around the
 * current local hour so the program guide and Now Playing bar always feel live.
 */
export function buildChannelSchedule(channel: Channel, nowDate: Date = new Date()): EpgProgram[] {
  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();
  const baseHourStart = Math.floor(nowMinutes / 60) * 60 - 60; // start 1 hour before current hour
  const templateList = SCHEDULE_TEMPLATES[channel.category] || SCHEDULE_TEMPLATES.General;

  // Deterministic offset per channel so programs stagger naturally across rows
  let seed = 0;
  for (let i = 0; i < channel.id.length; i++) {
    seed += channel.id.charCodeAt(i);
  }
  const startOffset = (seed % 3) * 15;
  let cursor = baseHourStart - startOffset;

  const programs: EpgProgram[] = [];
  for (let idx = 0; idx < 6; idx++) {
    const item = templateList[(idx + seed) % templateList.length];
    const start = cursor;
    const end = cursor + item.duration;
    programs.push({
      id: `${channel.id}-epg-${idx}`,
      channelId: channel.id,
      title: item.title,
      description: item.description,
      category: channel.category,
      startMinutes: start,
      endMinutes: end,
    });
    cursor = end;
  }

  return programs;
}

export function getCurrentAndNextProgram(
  channel: Channel,
  nowDate: Date = new Date(),
): { current: EpgProgram; next: EpgProgram | null; progressPct: number } {
  const schedule = buildChannelSchedule(channel, nowDate);
  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();

  const currentIdx = schedule.findIndex(
    (p) => nowMinutes >= p.startMinutes && nowMinutes < p.endMinutes,
  );
  const safeIdx = currentIdx >= 0 ? currentIdx : 1;
  const current = schedule[safeIdx] || schedule[0];
  const next = schedule[safeIdx + 1] || null;
  const span = Math.max(1, current.endMinutes - current.startMinutes);
  const elapsed = Math.min(span, Math.max(0, nowMinutes - current.startMinutes));
  const progressPct = Math.round((elapsed / span) * 100);

  return { current, next, progressPct };
}

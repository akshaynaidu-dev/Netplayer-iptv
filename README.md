# NetPlayer IPTV

A modern web-based IPTV broadcast console and universal stream player built with React, TypeScript, Tailwind CSS, `hls.js`, and Express. Watch live HLS channels, browse an interactive EPG program guide, import custom M3U/M3U8 playlists (including one-click free GitHub `iptv-org` India IPTV), or play direct media URLs in a dual-theme studio interface.

## Features

- **Adaptive HLS & Universal Stream Player**: Powered by `hls.js` with adaptive bitrate quality switching, multi-audio track selection, subtitle/caption support, Picture-in-Picture, aspect ratio modes (`Fit`, `Fill`, `16:9`, `4:3`), theater mode, and fullscreen playback.
- **Direct URL Mode**: Paste any `https://` HLS (`.m3u8`), YouTube (`watch`, `youtu.be`, `shorts`, `live`, `embed`), direct video (`.mp4`, `.webm`), or audio/radio (`.mp3`, `.aac`, `.flac`, `.ogg`, `.wav`, `.opus`) link with persistent recent link history.
- **Double-Tap Seek & Keyboard Controls**: Double-click/tap the left or right video zones to skip `-10s` / `+10s`, or use keyboard shortcuts (`Space`/`K` play/pause, `←`/`→` seek, `↑`/`↓` channel zap, `M` mute, `T` theater mode, `F` fullscreen).
- **M3U / M3U8 Playlist Manager**:
  - Import playlists from a remote URL (via the built-in SSRF-guarded server proxy), local `.m3u`/`.m3u8` file upload, raw pasted M3U text, or manual single-channel entry.
  - One-click **India Free IPTV (`iptv-org`)** preset inside the Import M3U modal.
  - Switch between multiple saved playlists, search/filter by category or favorites, and export any lineup back to standard `.m3u` format.
- **Interactive EPG Program Guide**: 4-hour broadcast timeline with current-time playhead, live elapsed progress bar, Up Next previews, and click-to-tune channel rows.
- **Broadcast Studio CSS System**: Layered dark broadcast and daylight studio themes, frosted glass panels, tabular monospace telemetry, sleep timer, and responsive desktop/mobile layouts.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, `hls.js`, Lucide icons
- **Backend**: Express (`server.ts`) providing `/api/fetch-playlist` with URL scheme checks, DNS-level private IP blocking, redirect validation, and size/timeout limits

## Getting Started

### Prerequisites

- Node.js 20+

### Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Production Build

```bash
npm run build
NODE_ENV=production npm start
```

### Type Check & Unit Tests

```bash
npm run lint
npx tsx --test src/utils/m3uParser.test.ts src/utils/mediaDetector.test.ts src/utils/urlGuard.test.ts
```

## Disclaimer

NetPlayer IPTV is a media player and playlist client. It does not host or redistribute broadcast content. Built-in demo channels use publicly available open test streams, and external community playlists (such as `iptv-org`) are fetched directly on user request.

## License

MIT

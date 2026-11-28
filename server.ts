import dns from 'node:dns/promises';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isPrivateOrReservedIp, validateExternalPlaylistUrl } from './src/utils/urlGuard.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MAX_PLAYLIST_BYTES = 5 * 1024 * 1024; // 5 MB safety limit
const FETCH_TIMEOUT_MS = 10_000;
const MAX_REDIRECTS = 3;

async function assertPublicHost(url: URL): Promise<void> {
  const hostname = url.hostname.replace(/^\[|\]$/g, '');
  const records = await dns.lookup(hostname, { all: true });
  if (!records.length) {
    throw new Error('Could not resolve playlist host.');
  }
  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error('Playlist host resolved to a restricted network address.');
    }
  }
}

async function fetchSafePlaylist(initialUrl: string): Promise<{ content: string; finalUrl: string; bytes: number }> {
  let currentRaw = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const checked = validateExternalPlaylistUrl(currentRaw);
    if (!checked.valid || !checked.url) {
      throw new Error(checked.reason || 'Invalid playlist URL.');
    }

    await assertPublicHost(checked.url);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
      const response = await fetch(checked.url.href, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'NetPlayer-IPTV/2.0',
          Accept: 'audio/x-mpegurl, application/vnd.apple.mpegurl, text/plain, */*',
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          throw new Error('Playlist server returned an empty redirect.');
        }
        currentRaw = new URL(location, checked.url).href;
        continue;
      }

      if (!response.ok) {
        throw new Error(`Remote playlist responded with HTTP ${response.status}.`);
      }

      const contentLengthHeader = response.headers.get('content-length');
      if (contentLengthHeader && Number(contentLengthHeader) > MAX_PLAYLIST_BYTES) {
        throw new Error('Playlist exceeds the 5 MB size limit.');
      }

      const reader = response.body?.getReader();
      if (!reader) {
        const text = await response.text();
        const bytes = Buffer.byteLength(text, 'utf8');
        if (bytes > MAX_PLAYLIST_BYTES) {
          throw new Error('Playlist exceeds the 5 MB size limit.');
        }
        return { content: text, finalUrl: checked.url.href, bytes };
      }

      const chunks: Uint8Array[] = [];
      let totalBytes = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          totalBytes += value.byteLength;
          if (totalBytes > MAX_PLAYLIST_BYTES) {
            await reader.cancel();
            throw new Error('Playlist exceeds the 5 MB size limit.');
          }
          chunks.push(value);
        }
      }

      const combined = Buffer.concat(chunks.map((c) => Buffer.from(c)));
      const content = combined.toString('utf8');
      return { content, finalUrl: checked.url.href, bytes: totalBytes };
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error('Too many redirects while fetching playlist.');
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/fetch-playlist', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const checked = validateExternalPlaylistUrl(rawUrl);
    if (!checked.valid) {
      res.status(400).json({ error: checked.reason || 'Invalid playlist URL.' });
      return;
    }

    try {
      const result = await fetchSafePlaylist(rawUrl);
      res.setHeader('Cache-Control', 'no-store');
      res.json(result);
    } catch (err) {
      const message =
        err instanceof Error && err.name === 'AbortError'
          ? 'Timed out while fetching the remote playlist.'
          : err instanceof Error
            ? err.message
            : 'Unable to fetch remote playlist.';
      res.status(422).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NetPlayer IPTV server listening on http://localhost:${PORT}`);
  });
}

startServer();

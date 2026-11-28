import { useState, type FormEvent } from 'react';
import { ArrowRight, Clock, Link2, Play, Trash2 } from 'lucide-react';
import type { DirectHistoryItem } from '../types/iptv';
import { detectMediaSource } from '../utils/mediaDetector';

interface DirectUrlViewProps {
  history: DirectHistoryItem[];
  onPlayDirectUrl: (url: string, title?: string) => void;
  onImportM3UUrl: (url: string) => void;
  onRemoveHistoryItem: (id: string) => void;
  onClearHistory: () => void;
}

const QUICK_SAMPLES = [
  {
    title: 'Mux Adaptive HLS Showcase',
    format: 'HLS .m3u8',
    url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
  },
  {
    title: 'Apple fMP4 Multi-Audio Reference',
    format: 'Multi-Track HLS',
    url: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8',
  },
  {
    title: 'Tears of Steel Open Cinema',
    format: 'HLS Cinema',
    url: 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
  },
  {
    title: 'SomaFM Groove Salad Live',
    format: 'MP3 Radio',
    url: 'https://ice1.somafm.com/groovesalad-128-mp3',
  },
  {
    title: 'Big Buck Bunny 4K (YouTube)',
    format: 'YouTube Embed',
    url: 'https://youtu.be/aqz-KE-bpKQ',
  },
];

export function DirectUrlView({
  history,
  onPlayDirectUrl,
  onImportM3UUrl,
  onRemoveHistoryItem,
  onClearHistory,
}: DirectUrlViewProps) {
  const [urlInput, setUrlInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);

    const detected = detectMediaSource(urlInput, false);
    if (detected.kind === 'invalid') {
      setErrorMessage(detected.error || "That doesn't look like a valid link.");
      return;
    }

    if (detected.kind === 'playlist') {
      onImportM3UUrl(detected.url);
      return;
    }

    onPlayDirectUrl(detected.url, titleInput.trim() || undefined);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Main Upgraded NetPlayer Stream Launcher */}
      <section className="studio-panel rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Direct Stream & Media Player
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Paste any secure stream link to play immediately with double-tap seek, adaptive quality, and multi-audio track switching. Pasting an <span className="font-mono-tabular">.m3u</span> URL opens the IPTV importer automatically.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
            <div>
              <label
                htmlFor="direct-url-input"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Stream or Media URL
              </label>
              <div className="relative">
                <Link2
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="direct-url-input"
                  type="url"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="https://example.com/live/stream.m3u8 or youtu.be/..."
                  className="w-full rounded-xl bg-slate-100 dark:bg-white/[0.05] border border-slate-300/80 dark:border-white/12 py-3 pl-10 pr-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-teal-500 dark:focus:border-teal-400 focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="direct-title-input"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Display Title (optional)
              </label>
              <input
                id="direct-title-input"
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder="e.g. News Feed HD"
                className="w-full rounded-xl bg-slate-100 dark:bg-white/[0.05] border border-slate-300/80 dark:border-white/12 py-3 px-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-teal-500 dark:focus:border-teal-400 focus:outline-none transition-colors"
              />
            </div>
          </div>

          {errorMessage && (
            <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
              {errorMessage}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Supported: HLS (.m3u8) · M3U Playlists · YouTube · MP4 / WebM · MP3 / AAC / FLAC / Opus
            </p>

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 dark:bg-teal-400 px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:bg-teal-700 dark:hover:bg-teal-300 transition-colors whitespace-nowrap"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>Play Stream</span>
            </button>
          </div>
        </form>
      </section>

      {/* Quick Test Legal Reference Streams */}
      <section className="studio-panel rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Reference Streams
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Verify adaptive HLS quality ladders, multi-audio track switching, progressive video, and radio audio.
          </p>
        </div>

        <div className="divide-y divide-slate-200/70 dark:divide-white/[0.07]">
          {QUICK_SAMPLES.map((sample) => (
            <div
              key={sample.url}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3 first:pt-1 last:pb-0"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {sample.title}
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                  <span>{sample.format}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono-tabular">{sample.url}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => onPlayDirectUrl(sample.url, sample.title)}
                className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-lg border border-slate-200 dark:border-white/12 bg-slate-100/80 dark:bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-teal-600 hover:text-white dark:hover:bg-teal-400 dark:hover:text-slate-950 hover:border-transparent transition-colors whitespace-nowrap shrink-0"
              >
                <span>Load Stream</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Recently Played Direct Links */}
      <section className="studio-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Recent Direct Links
            </h2>
          </div>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
            >
              Clear History
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-3">
            Links you launch from Direct URL mode will appear here for one-click replay.
          </p>
        ) : (
          <div className="divide-y divide-slate-200/70 dark:divide-white/[0.07]">
            {history.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <button
                  type="button"
                  onClick={() => onPlayDirectUrl(item.url, item.title)}
                  className="min-w-0 flex-1 text-left group"
                >
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">
                    {item.title}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                    <span>{item.kind.toUpperCase()}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono-tabular">{item.url}</span>
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveHistoryItem(item.id)}
                  aria-label={`Remove ${item.title} from recent history`}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

import { useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Moon,
  Star,
  Sun,
} from 'lucide-react';
import type { Channel, ThemeMode } from '../types/iptv';
import { getCurrentAndNextProgram } from '../data/curatedChannels';
import { formatMinutesAsClock } from '../utils/mediaDetector';
import { ChannelMonogram } from './ChannelMonogram';

interface NowPlayingBarProps {
  channel: Channel | null;
  directOverride: { title: string; url: string } | null;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onPrevChannel: () => void;
  onNextChannel: () => void;
  onClearDirectOverride: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  sleepMinutesLeft: number | null;
  onSetSleepTimer: (minutes: number | null) => void;
}

export function NowPlayingBar({
  channel,
  directOverride,
  isFavorite,
  onToggleFavorite,
  onPrevChannel,
  onNextChannel,
  onClearDirectOverride,
  theme,
  onToggleTheme,
  sleepMinutesLeft,
  onSetSleepTimer,
}: NowPlayingBarProps) {
  const [copied, setCopied] = useState(false);

  const activeUrl = directOverride?.url || channel?.url || '';
  const epg = channel && !directOverride ? getCurrentAndNextProgram(channel) : null;

  const handleCopyUrl = () => {
    if (!activeUrl) return;
    navigator.clipboard?.writeText(activeUrl).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section
      aria-label="Now playing details and controls"
      className="studio-panel rounded-2xl p-4 sm:p-5 space-y-4"
    >
      {/* Top row: Channel identity + quick workspace actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          {channel && !directOverride ? (
            <ChannelMonogram channel={channel} size="lg" />
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-600/12 dark:bg-teal-400/15 border border-teal-600/20 dark:border-teal-400/25 font-display text-sm font-bold text-teal-700 dark:text-teal-300">
              URL
            </div>
          )}

          <div className="min-w-0">
            <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white truncate">
              {directOverride?.title || channel?.name || 'Ready to stream'}
            </h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
              {directOverride ? (
                <>
                  <span>Direct Stream</span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={onClearDirectOverride}
                    className="font-medium text-teal-600 dark:text-teal-400 hover:underline"
                  >
                    Return to Live TV
                  </button>
                </>
              ) : channel ? (
                <>
                  <span className="font-mono-tabular">CH {channel.number}</span>
                  <span aria-hidden="true">·</span>
                  <span>{channel.category}</span>
                  {channel.country && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{channel.country}</span>
                    </>
                  )}
                  {channel.language && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{channel.language}</span>
                    </>
                  )}
                  {channel.resolution && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{channel.resolution}</span>
                    </>
                  )}
                </>
              ) : (
                <span>Select any channel from the lineup</span>
              )}
            </div>
          </div>
        </div>

        {/* Workspace utility toolbar */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {channel && !directOverride && (
            <>
              <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100/70 dark:bg-white/[0.04] p-0.5">
                <button
                  type="button"
                  onClick={onPrevChannel}
                  aria-label="Tune to previous channel"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-white/10 transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onNextChannel}
                  aria-label="Tune to next channel"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-white/10 transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={onToggleFavorite}
                aria-pressed={isFavorite}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  isFavorite
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                    : 'border-slate-200 dark:border-white/10 bg-slate-100/70 dark:bg-white/[0.04] text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-white/10'
                }`}
              >
                <Star className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`} aria-hidden="true" />
                <span>{isFavorite ? 'Favorited' : 'Favorite'}</span>
              </button>
            </>
          )}

          {activeUrl && (
            <button
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100/70 dark:bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{copied ? 'Copied' : 'Copy Link'}</span>
            </button>
          )}

          {/* Sleep Timer Selector */}
          <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100/70 dark:bg-white/[0.04] px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200">
            <Clock className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
            <span className="sr-only">Sleep timer</span>
            <select
              aria-label="Sleep timer"
              value={sleepMinutesLeft ?? 0}
              onChange={(e) => {
                const v = Number(e.target.value);
                onSetSleepTimer(v > 0 ? v : null);
              }}
              className="bg-transparent text-xs font-medium outline-none cursor-pointer"
            >
              <option value={0} className="bg-white dark:bg-slate-900">
                Sleep Off
              </option>
              <option value={15} className="bg-white dark:bg-slate-900">
                15m Sleep
              </option>
              <option value={30} className="bg-white dark:bg-slate-900">
                30m Sleep
              </option>
              <option value={60} className="bg-white dark:bg-slate-900">
                60m Sleep
              </option>
            </select>
          </label>

          {/* Dual Studio Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light studio theme' : 'Switch to dark broadcast theme'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100/70 dark:bg-white/[0.04] text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Live EPG Program Progress Strip */}
      {epg && (
        <div className="border-t border-slate-200/80 dark:border-white/8 pt-4 grid gap-4 md:grid-cols-3">
          <div className="md:col-span-2 space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
                  On Air Now
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono-tabular">
                    {formatMinutesAsClock(epg.current.startMinutes)} –{' '}
                    {formatMinutesAsClock(epg.current.endMinutes)}
                  </span>
                </p>
                <h2 className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {epg.current.title}
                </h2>
              </div>
              <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                {epg.progressPct}% elapsed
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Current program progress"
              aria-valuenow={epg.progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10"
            >
              <div
                className="h-full rounded-full bg-teal-600 dark:bg-teal-400 transition-all duration-300"
                style={{ width: `${epg.progressPct}%` }}
              />
            </div>

            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {epg.current.description}
            </p>
          </div>

          {epg.next && (
            <div className="border-t md:border-t-0 md:border-l border-slate-200/80 dark:border-white/8 pt-3 md:pt-0 md:pl-4 flex flex-col justify-center">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Up Next
                <span aria-hidden="true"> · </span>
                <span className="font-mono-tabular">
                  {formatMinutesAsClock(epg.next.startMinutes)}
                </span>
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {epg.next.title}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                {epg.next.description}
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

import { useMemo, useState } from 'react';
import { CalendarClock, Play } from 'lucide-react';
import type { Channel } from '../types/iptv';
import {
  buildChannelSchedule,
  CINEMA_STILL_URL,
  NEWSROOM_STILL_URL,
  SCIENCE_COSMOS_URL,
} from '../data/curatedChannels';
import { formatMinutesAsClock } from '../utils/mediaDetector';
import { ChannelMonogram } from './ChannelMonogram';

interface EpgGuideViewProps {
  channels: Channel[];
  activeChannelId: string | null;
  onTuneChannel: (channel: Channel) => void;
}

const FEATURED_ARTWORK = [
  {
    key: 'News',
    image: NEWSROOM_STILL_URL,
    subtitle: 'International Broadcast Desk',
  },
  {
    key: 'Cinema',
    image: CINEMA_STILL_URL,
    subtitle: 'Restored Wide-Format Screening',
  },
  {
    key: 'Science',
    image: SCIENCE_COSMOS_URL,
    subtitle: 'Orbital Telemetry & Documentary',
  },
];

export function EpgGuideView({ channels, activeChannelId, onTuneChannel }: EpgGuideViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const now = useMemo(() => new Date(), []);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const windowStart = Math.floor(nowMinutes / 60) * 60 - 60;
  const windowTotalMinutes = 240; // 4-hour schedule timeline
  const windowEnd = windowStart + windowTotalMinutes;

  const timeSlots = useMemo(() => {
    const slots: number[] = [];
    for (let m = windowStart; m < windowEnd; m += 30) {
      slots.push(m);
    }
    return slots;
  }, [windowStart, windowEnd]);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(channels.map((c) => c.category)))],
    [channels],
  );

  const visibleChannels = useMemo(
    () =>
      selectedCategory === 'All'
        ? channels
        : channels.filter((c) => c.category === selectedCategory),
    [channels, selectedCategory],
  );

  const featuredSpotlights = useMemo(() => {
    return FEATURED_ARTWORK.map((slot) => {
      const matched =
        channels.find((c) => c.category === slot.key) || channels[0];
      return { ...slot, channel: matched };
    }).filter((item) => Boolean(item.channel));
  }, [channels]);

  const nowPercent = Math.min(
    100,
    Math.max(0, ((nowMinutes - windowStart) / windowTotalMinutes) * 100),
  );

  return (
    <div className="space-y-6">
      {/* Page Title & Category Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Broadcast Program Guide
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Browse live and upcoming broadcasts across your active playlist. Click any channel to tune in.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
          <CalendarClock className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
          <span>Local Time {formatMinutesAsClock(nowMinutes)}</span>
        </div>
      </div>

      {/* Featured Broadcast Spotlights using generated editorial stills */}
      {featuredSpotlights.length > 0 && (
        <section aria-label="Featured live broadcasts" className="grid gap-4 md:grid-cols-3">
          {featuredSpotlights.map(({ key, image, subtitle, channel }) => {
            const schedule = buildChannelSchedule(channel, now);
            const onAir =
              schedule.find((p) => nowMinutes >= p.startMinutes && nowMinutes < p.endMinutes) ||
              schedule[1] ||
              schedule[0];

            return (
              <button
                key={key}
                type="button"
                onClick={() => onTuneChannel(channel)}
                className="group relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10 text-left focus-visible:ring-2 focus-visible:ring-teal-400"
              >
                <img
                  src={image}
                  alt={`${channel.name} broadcast preview`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/15" />
                <div className="absolute inset-x-0 bottom-0 p-4 space-y-1">
                  <p className="text-xs text-teal-300 font-medium">
                    <span className="font-mono-tabular">CH {channel.number}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{subtitle}</span>
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-semibold text-white truncate">
                      {onAir?.title || channel.name}
                    </h2>
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-400 text-slate-950 transition-transform duration-150 group-hover:scale-105">
                      <Play className="h-3.5 w-3.5 fill-current ml-0.5" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 truncate">{channel.name}</p>
                </div>
              </button>
            );
          })}
        </section>
      )}

      {/* Category Filter Strip */}
      <div
        role="tablist"
        aria-label="Filter program guide by category"
        className="flex flex-wrap items-center gap-1.5"
      >
        {categories.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'bg-teal-600 dark:bg-teal-400 text-white dark:text-slate-950 font-semibold'
                  : 'studio-panel text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Horizontal EPG Timeline Grid */}
      <section aria-label="Schedule timeline" className="studio-panel rounded-2xl overflow-hidden">
        <div className="studio-scroll overflow-x-auto">
          <div className="min-w-[920px]">
            {/* Timeline Header */}
            <div className="grid grid-cols-[256px_1fr] border-b border-slate-200 dark:border-white/10 bg-slate-100/70 dark:bg-white/[0.03]">
              <div className="px-4 py-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Channel
              </div>
              <div className="relative grid grid-cols-8 divide-x divide-slate-200/70 dark:divide-white/[0.06]">
                {timeSlots.map((slot) => (
                  <div
                    key={slot}
                    className="px-3 py-3 font-mono-tabular text-xs font-medium text-slate-500 dark:text-slate-400"
                  >
                    {formatMinutesAsClock(slot)}
                  </div>
                ))}
              </div>
            </div>

            {/* Channel Schedule Rows */}
            <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
              {visibleChannels.slice(0, 40).map((ch) => {
                const isActive = ch.id === activeChannelId;
                const schedule = buildChannelSchedule(ch, now);

                return (
                  <div
                    key={ch.id}
                    className={`grid grid-cols-[256px_1fr] ${
                      isActive ? 'bg-teal-600/[0.06] dark:bg-teal-400/[0.06]' : ''
                    }`}
                  >
                    {/* Channel Axis Cell */}
                    <button
                      type="button"
                      onClick={() => onTuneChannel(ch)}
                      className="flex items-center gap-2.5 px-4 py-3 text-left border-r border-slate-200/70 dark:border-white/[0.08] hover:bg-slate-100 dark:hover:bg-white/[0.04] transition-colors"
                    >
                      <span className="font-mono-tabular text-xs text-slate-400 w-7 shrink-0">
                        {ch.number}
                      </span>
                      <ChannelMonogram channel={ch} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {ch.name}
                        </p>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {ch.category}
                        </p>
                      </div>
                    </button>

                    {/* Timeline Program Blocks */}
                    <div className="relative h-16 overflow-hidden">
                      {/* Vertical Current Time Playhead */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute top-0 bottom-0 z-20 w-px bg-teal-500 dark:bg-teal-400"
                        style={{ left: `${nowPercent}%` }}
                      />

                      {schedule.map((prog) => {
                        const clampedStart = Math.max(windowStart, prog.startMinutes);
                        const clampedEnd = Math.min(windowEnd, prog.endMinutes);
                        if (clampedEnd <= clampedStart) return null;

                        const leftPct =
                          ((clampedStart - windowStart) / windowTotalMinutes) * 100;
                        const widthPct =
                          ((clampedEnd - clampedStart) / windowTotalMinutes) * 100;
                        const isLiveNow =
                          nowMinutes >= prog.startMinutes && nowMinutes < prog.endMinutes;

                        return (
                          <button
                            key={prog.id}
                            type="button"
                            onClick={() => onTuneChannel(ch)}
                            style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                            className={`absolute top-1.5 bottom-1.5 rounded-lg border px-2.5 py-1.5 text-left overflow-hidden transition-colors ${
                              isLiveNow
                                ? 'bg-teal-600/12 dark:bg-teal-400/15 border-teal-600/35 dark:border-teal-400/35 text-slate-900 dark:text-white'
                                : 'bg-slate-100/80 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/[0.07]'
                            }`}
                          >
                            <p className="truncate text-xs font-semibold">{prog.title}</p>
                            <p className="mt-0.5 truncate font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                              {formatMinutesAsClock(prog.startMinutes)} –{' '}
                              {formatMinutesAsClock(prog.endMinutes)}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        {visibleChannels.length > 40 && (
          <div className="border-t border-slate-200 dark:border-white/10 px-4 py-3 text-xs text-slate-500 dark:text-slate-400 text-center">
            Showing first 40 of {visibleChannels.length} channels in this category · Use category tabs above to narrow the guide.
          </div>
        )}
      </section>
    </div>
  );
}

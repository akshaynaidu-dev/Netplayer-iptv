import { useEffect, useMemo, useState } from 'react';
import { Play, Search, Star, X } from 'lucide-react';
import type { Channel } from '../types/iptv';
import { getCurrentAndNextProgram } from '../data/curatedChannels';
import { ChannelMonogram } from './ChannelMonogram';

const SIDEBAR_PAGE_SIZE = 80;

interface ChannelSidebarProps {
  channels: Channel[];
  activeChannelId: string | null;
  favoriteIds: Set<string>;
  searchQuery: string;
  selectedCategory: string;
  onSearchChange: (q: string) => void;
  onSelectCategory: (cat: string) => void;
  onSelectChannel: (channel: Channel) => void;
  onToggleFavorite: (channelId: string) => void;
  playlistName: string;
}

export function ChannelSidebar({
  channels,
  activeChannelId,
  favoriteIds,
  searchQuery,
  selectedCategory,
  onSearchChange,
  onSelectCategory,
  onSelectChannel,
  onToggleFavorite,
  playlistName,
}: ChannelSidebarProps) {
  const [visibleLimit, setVisibleLimit] = useState(SIDEBAR_PAGE_SIZE);

  useEffect(() => {
    setVisibleLimit(SIDEBAR_PAGE_SIZE);
  }, [searchQuery, selectedCategory, playlistName]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(channels.map((c) => c.category)));
    return ['All', 'Favorites', ...unique];
  }, [channels]);

  const filteredChannels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return channels.filter((ch) => {
      if (selectedCategory === 'Favorites' && !favoriteIds.has(ch.id)) {
        return false;
      }
      if (selectedCategory !== 'All' && selectedCategory !== 'Favorites' && ch.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        ch.name.toLowerCase().includes(q) ||
        ch.category.toLowerCase().includes(q) ||
        ch.number.includes(q) ||
        (ch.country?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [channels, favoriteIds, searchQuery, selectedCategory]);

  const visibleChannels = useMemo(
    () => filteredChannels.slice(0, visibleLimit),
    [filteredChannels, visibleLimit],
  );

  return (
    <aside
      aria-label="Channel directory"
      className="studio-panel flex flex-col rounded-2xl overflow-hidden lg:h-[calc(100vh-5.5rem)] lg:sticky lg:top-[4.5rem]"
    >
      {/* Directory Header & Search */}
      <div className="border-b border-slate-200/80 dark:border-white/8 p-4 space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {playlistName}
          </h2>
          <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400 shrink-0">
            {filteredChannels.length} / {channels.length}
          </span>
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search channels"
            placeholder="Search channel or number…"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full rounded-xl bg-slate-100/90 dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 py-2 pl-9 pr-9 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-500 dark:focus:border-teal-400 focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear channel search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Interactive Category Filter Buttons */}
        <div
          role="tablist"
          aria-label="Filter channels by category"
          className="studio-scroll flex flex-wrap items-center gap-1.5 max-h-24 overflow-y-auto pr-0.5"
        >
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectCategory(cat)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  active
                    ? 'bg-teal-600 dark:bg-teal-400 text-white dark:text-slate-950 font-semibold'
                    : 'bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-white/10'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Channel Rows */}
      <div className="studio-scroll flex-1 overflow-y-auto divide-y divide-slate-200/60 dark:divide-white/[0.06] max-h-[420px] lg:max-h-none">
        {filteredChannels.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <p className="font-display text-sm font-semibold text-slate-800 dark:text-slate-200">
              {selectedCategory === 'Favorites'
                ? 'No favorite channels yet'
                : 'No matching channels'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {selectedCategory === 'Favorites'
                ? 'Star any channel to pin it here for quick tuning.'
                : 'Try a different keyword or clear the active category filter.'}
            </p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onSelectCategory('All');
              }}
              className="mt-4 rounded-lg border border-slate-300 dark:border-white/15 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
            >
              Show All Channels
            </button>
          </div>
        ) : (
          <>
            {visibleChannels.map((ch) => {
              const isActive = ch.id === activeChannelId;
              const isFav = favoriteIds.has(ch.id);
              const { current } = getCurrentAndNextProgram(ch);

              return (
                <div
                  key={ch.id}
                  className={`group flex items-center gap-2.5 px-3 py-2.5 transition-colors duration-150 ${
                    isActive
                      ? 'bg-teal-600/[0.09] dark:bg-teal-400/[0.11]'
                      : 'hover:bg-slate-100/80 dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectChannel(ch)}
                    aria-current={isActive ? 'true' : undefined}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:rounded-lg"
                  >
                    <span
                      className={`w-7 shrink-0 font-mono-tabular text-xs font-medium ${
                        isActive
                          ? 'text-teal-700 dark:text-teal-300 font-semibold'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {ch.number}
                    </span>

                    <ChannelMonogram channel={ch} size="sm" />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`truncate text-sm font-medium ${
                            isActive
                              ? 'text-slate-950 dark:text-white font-semibold'
                              : 'text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          {ch.name}
                        </span>
                        {isActive && (
                          <Play
                            className="h-3 w-3 shrink-0 fill-teal-600 text-teal-600 dark:fill-teal-400 dark:text-teal-400"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                        {current.title}
                        <span aria-hidden="true"> · </span>
                        <span>{ch.category}</span>
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(ch.id)}
                    aria-label={isFav ? `Remove ${ch.name} from favorites` : `Add ${ch.name} to favorites`}
                    aria-pressed={isFav}
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                      isFav
                        ? 'text-amber-500 dark:text-amber-400 hover:bg-amber-500/10'
                        : 'text-slate-400 opacity-70 hover:opacity-100 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-white/10'
                    }`}
                  >
                    <Star className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
                  </button>
                </div>
              );
            })}

            {filteredChannels.length > visibleChannels.length && (
              <div className="p-3">
                <button
                  type="button"
                  onClick={() => setVisibleLimit((n) => n + SIDEBAR_PAGE_SIZE)}
                  className="w-full rounded-xl border border-slate-200 dark:border-white/12 bg-slate-100/70 dark:bg-white/[0.04] py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors font-mono-tabular"
                >
                  Show more channels ({filteredChannels.length - visibleChannels.length} remaining)
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
}

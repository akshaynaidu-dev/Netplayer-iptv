import { Check, Download, ListVideo, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { PlaylistSource } from '../types/iptv';
import { exportM3U } from '../utils/m3uParser';

interface PlaylistsViewProps {
  playlists: PlaylistSource[];
  activePlaylistId: string;
  onSelectPlaylist: (playlistId: string) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onResetCurated: () => void;
  onOpenImport: () => void;
}

export function PlaylistsView({
  playlists,
  activePlaylistId,
  onSelectPlaylist,
  onDeletePlaylist,
  onResetCurated,
  onOpenImport,
}: PlaylistsViewProps) {
  const handleDownloadM3U = (playlist: PlaylistSource) => {
    const content = exportM3U(playlist.channels);
    const blob = new Blob([content], { type: 'audio/x-mpegurl;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${playlist.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.m3u`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            IPTV Playlists & Sources
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Switch between saved M3U lineups, export playlists to standard M3U format, or import a new channel directory.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onResetCurated}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/12 bg-slate-100/80 dark:bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Restore Starter</span>
          </button>
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 dark:bg-teal-400 px-3.5 py-2 text-xs font-semibold text-white dark:text-slate-950 hover:bg-teal-700 dark:hover:bg-teal-300 transition-colors whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Import Playlist</span>
          </button>
        </div>
      </div>

      <section aria-label="Saved playlists" className="studio-panel rounded-2xl overflow-hidden">
        <div className="divide-y divide-slate-200/80 dark:divide-white/[0.07]">
          {playlists.map((pl) => {
            const isActive = pl.id === activePlaylistId;
            const categoryCount = new Set(pl.channels.map((c) => c.category)).size;
            const dateLabel = new Date(pl.createdAt).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });

            return (
              <div
                key={pl.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 transition-colors ${
                  isActive ? 'bg-teal-600/[0.06] dark:bg-teal-400/[0.07]' : ''
                }`}
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <div
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                      isActive
                        ? 'bg-teal-600/15 dark:bg-teal-400/15 border-teal-600/30 dark:border-teal-400/30 text-teal-700 dark:text-teal-300'
                        : 'bg-slate-100 dark:bg-white/[0.04] border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <ListVideo className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white truncate">
                        {pl.name}
                      </h2>
                      {isActive && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-300">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Active
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono-tabular">{pl.channels.length} channels</span>
                      <span aria-hidden="true"> · </span>
                      <span>{categoryCount} categories</span>
                      <span aria-hidden="true"> · </span>
                      <span>Source: {pl.sourceType}</span>
                      <span aria-hidden="true"> · </span>
                      <span>Added {dateLabel}</span>
                    </p>
                    {pl.sourceUrl && (
                      <p className="mt-1 truncate font-mono-tabular text-[11px] text-slate-400 dark:text-slate-500 max-w-xl">
                        {pl.sourceUrl}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {!isActive && (
                    <button
                      type="button"
                      onClick={() => onSelectPlaylist(pl.id)}
                      className="rounded-lg bg-teal-600 dark:bg-teal-400 px-3.5 py-2 text-xs font-semibold text-white dark:text-slate-950 hover:bg-teal-700 dark:hover:bg-teal-300 transition-colors whitespace-nowrap"
                    >
                      Load Lineup
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDownloadM3U(pl)}
                    aria-label={`Export ${pl.name} as M3U`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/12 bg-slate-100/80 dark:bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Export M3U</span>
                  </button>

                  {pl.sourceType !== 'curated' && (
                    <button
                      type="button"
                      onClick={() => onDeletePlaylist(pl.id)}
                      aria-label={`Delete playlist ${pl.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-white/12 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-500/30 hover:bg-rose-500/10 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Supported M3U Format Reference */}
      <section aria-label="Supported M3U format attributes" className="studio-panel rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Supported Extended M3U Attributes
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            NetPlayer automatically reads standard IPTV tags when importing playlists from remote URLs, local files, or pasted text.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          {[
            { tag: 'group-title', desc: 'Organizes channels into filterable sidebar and EPG categories.' },
            { tag: 'tvg-chno', desc: 'Preserves broadcast channel numbers for keyboard zapping.' },
            { tag: 'tvg-logo', desc: 'Loads verified station emblems with automatic monogram fallback.' },
            { tag: 'tvg-country / lang', desc: 'Displays broadcast region and language metadata in Now Playing.' },
          ].map((item) => (
            <div
              key={item.tag}
              className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-100/60 dark:bg-white/[0.02] p-3.5 space-y-1"
            >
              <p className="font-mono-tabular font-semibold text-teal-700 dark:text-teal-300">
                {item.tag}
              </p>
              <p className="leading-relaxed text-slate-600 dark:text-slate-400">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

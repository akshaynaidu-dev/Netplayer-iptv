import { useCallback, useEffect, useMemo, useState } from 'react';
import { TopBar } from './components/TopBar';
import { VideoPlayerStage } from './components/VideoPlayerStage';
import { ChannelSidebar } from './components/ChannelSidebar';
import { NowPlayingBar } from './components/NowPlayingBar';
import { EpgGuideView } from './components/EpgGuideView';
import { DirectUrlView } from './components/DirectUrlView';
import { PlaylistsView } from './components/PlaylistsView';
import { ImportM3UModal } from './components/ImportM3UModal';
import { CURATED_PLAYLIST } from './data/curatedChannels';
import { detectMediaSource } from './utils/mediaDetector';
import type {
  AppView,
  Channel,
  DirectHistoryItem,
  PlaylistSource,
  ThemeMode,
} from './types/iptv';

const STORAGE_KEYS = {
  playlists: 'netplayer_iptv_playlists_v1',
  activePlaylistId: 'netplayer_iptv_active_playlist_v1',
  favorites: 'netplayer_iptv_favorites_v1',
  history: 'netplayer_iptv_direct_history_v1',
  theme: 'netplayer_iptv_theme_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('live');
  const [theme, setTheme] = useState<ThemeMode>(() =>
    readStorage<ThemeMode>(STORAGE_KEYS.theme, 'dark'),
  );

  const [playlists, setPlaylists] = useState<PlaylistSource[]>(() => {
    const saved = readStorage<PlaylistSource[]>(STORAGE_KEYS.playlists, []);
    if (saved.length > 0) return saved;
    return [CURATED_PLAYLIST];
  });

  const [activePlaylistId, setActivePlaylistId] = useState<string>(() =>
    readStorage<string>(STORAGE_KEYS.activePlaylistId, CURATED_PLAYLIST.id),
  );

  const [favoriteIdsList, setFavoriteIdsList] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.favorites, ['ch-002-arthouse-one', 'ch-003-orbital-science']),
  );

  const [directHistory, setDirectHistory] = useState<DirectHistoryItem[]>(() =>
    readStorage<DirectHistoryItem[]>(STORAGE_KEYS.history, []),
  );

  const activePlaylist = useMemo(
    () => playlists.find((p) => p.id === activePlaylistId) || playlists[0] || CURATED_PLAYLIST,
    [playlists, activePlaylistId],
  );

  const [activeChannelId, setActiveChannelId] = useState<string | null>(
    () => activePlaylist.channels[0]?.id ?? null,
  );
  const [directOverride, setDirectOverride] = useState<{ title: string; url: string } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [theaterMode, setTheaterMode] = useState(false);

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importInitialUrl, setImportInitialUrl] = useState<string | undefined>(undefined);
  const [sleepMinutesLeft, setSleepMinutesLeft] = useState<number | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  const favoriteIds = useMemo(() => new Set(favoriteIdsList), [favoriteIdsList]);

  const activeChannel = useMemo(() => {
    if (!activeChannelId) return activePlaylist.channels[0] ?? null;
    return (
      activePlaylist.channels.find((ch) => ch.id === activeChannelId) ||
      activePlaylist.channels[0] ||
      null
    );
  }, [activePlaylist, activeChannelId]);

  // Sync theme class on document root
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(theme));
    } catch {
      // Ignore storage quota errors
    }
  }, [theme]);

  // Persist user data cleanly
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.playlists, JSON.stringify(playlists));
    } catch {
      // Ignore storage quota errors
    }
  }, [playlists]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.activePlaylistId, JSON.stringify(activePlaylist.id));
    } catch {
      // Ignore
    }
  }, [activePlaylist.id]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favoriteIdsList));
    } catch {
      // Ignore
    }
  }, [favoriteIdsList]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(directHistory));
    } catch {
      // Ignore
    }
  }, [directHistory]);

  // Sleep timer countdown
  useEffect(() => {
    if (sleepMinutesLeft === null) return;
    const timer = window.setInterval(() => {
      setSleepMinutesLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          // Pause active media elements when sleep timer completes
          document.querySelectorAll('video, audio').forEach((el) => {
            (el as HTMLMediaElement).pause();
          });
          setStatusToast('Sleep timer reached — playback paused.');
          return null;
        }
        return prev - 1;
      });
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [sleepMinutesLeft]);

  // Auto-dismiss transient toast
  useEffect(() => {
    if (!statusToast) return;
    const id = window.setTimeout(() => setStatusToast(null), 3500);
    return () => window.clearTimeout(id);
  }, [statusToast]);

  const handleSelectChannel = useCallback((channel: Channel) => {
    setDirectOverride(null);
    setActiveChannelId(channel.id);
    setActiveView('live');
  }, []);

  const handleStepChannel = useCallback(
    (direction: -1 | 1) => {
      const list = activePlaylist.channels;
      if (list.length === 0) return;
      const idx = list.findIndex((c) => c.id === activeChannel?.id);
      const nextIdx =
        idx === -1 ? 0 : (idx + direction + list.length) % list.length;
      setDirectOverride(null);
      setActiveChannelId(list[nextIdx].id);
    },
    [activePlaylist.channels, activeChannel?.id],
  );

  const handleToggleFavorite = useCallback((channelId: string) => {
    setFavoriteIdsList((prev) =>
      prev.includes(channelId) ? prev.filter((id) => id !== channelId) : [...prev, channelId],
    );
  }, []);

  const handlePlayDirectUrl = useCallback((url: string, title?: string) => {
    const detected = detectMediaSource(url, true);
    const derivedTitle =
      title ||
      (detected.kind === 'youtube'
        ? 'YouTube Direct Stream'
        : new URL(url).hostname.replace(/^www\./, ''));

    setDirectOverride({ title: derivedTitle, url: detected.url });
    setActiveView('live');

    setDirectHistory((prev) => {
      const filtered = prev.filter((item) => item.url !== detected.url);
      const entry: DirectHistoryItem = {
        id: `hist-${Date.now()}`,
        title: derivedTitle,
        url: detected.url,
        kind: detected.kind,
        playedAt: new Date().toISOString(),
      };
      return [entry, ...filtered].slice(0, 12);
    });
  }, []);

  const handleImportChannels = useCallback(
    (payload: {
      playlistName: string;
      channels: Channel[];
      sourceType: 'url' | 'file' | 'paste' | 'manual';
      sourceUrl?: string;
      mode: 'new' | 'append';
    }) => {
      if (payload.mode === 'append') {
        setPlaylists((prev) =>
          prev.map((pl) => {
            if (pl.id !== activePlaylist.id) return pl;
            const existingUrls = new Set(pl.channels.map((c) => c.url));
            const nextStart = pl.channels.length + 1;
            const additions = payload.channels
              .filter((c) => !existingUrls.has(c.url))
              .map((c, idx) => ({
                ...c,
                number: String(nextStart + idx).padStart(3, '0'),
              }));
            return { ...pl, channels: [...pl.channels, ...additions] };
          }),
        );
        if (payload.channels[0]) {
          setDirectOverride(null);
          setActiveChannelId(payload.channels[0].id);
        }
        setActiveView('live');
        setStatusToast(`Added ${payload.channels.length} channel(s) to ${activePlaylist.name}.`);
        return;
      }

      const newPlaylist: PlaylistSource = {
        id: `playlist-${Date.now()}`,
        name: payload.playlistName,
        sourceType: payload.sourceType,
        sourceUrl: payload.sourceUrl,
        createdAt: new Date().toISOString(),
        channels: payload.channels,
      };
      setPlaylists((prev) => [newPlaylist, ...prev]);
      setActivePlaylistId(newPlaylist.id);
      setDirectOverride(null);
      setActiveChannelId(newPlaylist.channels[0]?.id ?? null);
      setSelectedCategory('All');
      setSearchQuery('');
      setActiveView('live');
      setStatusToast(`Loaded ${newPlaylist.name} (${newPlaylist.channels.length} channels).`);
    },
    [activePlaylist.id, activePlaylist.name],
  );

  const handleSelectPlaylist = (playlistId: string) => {
    const found = playlists.find((p) => p.id === playlistId);
    if (!found) return;
    setActivePlaylistId(found.id);
    setDirectOverride(null);
    setActiveChannelId(found.channels[0]?.id ?? null);
    setSelectedCategory('All');
    setSearchQuery('');
    setActiveView('live');
  };

  const handleDeletePlaylist = (playlistId: string) => {
    setPlaylists((prev) => {
      const remaining = prev.filter((p) => p.id !== playlistId);
      const safeList = remaining.length > 0 ? remaining : [CURATED_PLAYLIST];
      if (activePlaylistId === playlistId) {
        setActivePlaylistId(safeList[0].id);
        setActiveChannelId(safeList[0].channels[0]?.id ?? null);
      }
      return safeList;
    });
  };

  const handleResetCurated = () => {
    setPlaylists((prev) => {
      const withoutCurated = prev.filter((p) => p.id !== CURATED_PLAYLIST.id);
      return [CURATED_PLAYLIST, ...withoutCurated];
    });
    setActivePlaylistId(CURATED_PLAYLIST.id);
    setDirectOverride(null);
    setActiveChannelId(CURATED_PLAYLIST.channels[0]?.id ?? null);
    setSelectedCategory('All');
    setSearchQuery('');
    setStatusToast('Restored NetPlayer Curated Lineup.');
  };

  return (
    <div className="relative min-h-screen flex flex-col">
      {/* Subtle animated studio lighting backdrop */}
      <div className="studio-ambient-bg" aria-hidden="true" />

      <div className="relative z-10 flex min-h-screen flex-col">
        <TopBar
          activeView={activeView}
          onSelectView={setActiveView}
          onOpenImport={() => {
            setImportInitialUrl(undefined);
            setImportModalOpen(true);
          }}
        />

        <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 sm:px-6 py-5 sm:py-6">
          {activeView === 'live' && (
            <div
              className={`grid gap-5 items-start ${
                theaterMode
                  ? 'grid-cols-1'
                  : 'grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px]'
              }`}
            >
              {/* Primary Theater Column */}
              <div className="space-y-4 min-w-0">
                <VideoPlayerStage
                  channel={activeChannel}
                  directOverride={directOverride}
                  theaterMode={theaterMode}
                  onToggleTheaterMode={() => setTheaterMode((m) => !m)}
                  onPrevChannel={() => handleStepChannel(-1)}
                  onNextChannel={() => handleStepChannel(1)}
                  onOpenImport={() => {
                    setImportInitialUrl(undefined);
                    setImportModalOpen(true);
                  }}
                />

                <NowPlayingBar
                  channel={activeChannel}
                  directOverride={directOverride}
                  isFavorite={activeChannel ? favoriteIds.has(activeChannel.id) : false}
                  onToggleFavorite={() => {
                    if (activeChannel) handleToggleFavorite(activeChannel.id);
                  }}
                  onPrevChannel={() => handleStepChannel(-1)}
                  onNextChannel={() => handleStepChannel(1)}
                  onClearDirectOverride={() => setDirectOverride(null)}
                  theme={theme}
                  onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                  sleepMinutesLeft={sleepMinutesLeft}
                  onSetSleepTimer={(mins) => {
                    setSleepMinutesLeft(mins);
                    if (mins) setStatusToast(`Sleep timer set for ${mins} minutes.`);
                  }}
                />
              </div>

              {/* Channel Directory Column */}
              <ChannelSidebar
                channels={activePlaylist.channels}
                activeChannelId={directOverride ? null : activeChannel?.id ?? null}
                favoriteIds={favoriteIds}
                searchQuery={searchQuery}
                selectedCategory={selectedCategory}
                onSearchChange={setSearchQuery}
                onSelectCategory={setSelectedCategory}
                onSelectChannel={handleSelectChannel}
                onToggleFavorite={handleToggleFavorite}
                playlistName={activePlaylist.name}
              />
            </div>
          )}

          {activeView === 'guide' && (
            <EpgGuideView
              channels={activePlaylist.channels}
              activeChannelId={activeChannel?.id ?? null}
              onTuneChannel={handleSelectChannel}
            />
          )}

          {activeView === 'direct' && (
            <DirectUrlView
              history={directHistory}
              onPlayDirectUrl={handlePlayDirectUrl}
              onImportM3UUrl={(url) => {
                setImportInitialUrl(url);
                setImportModalOpen(true);
              }}
              onRemoveHistoryItem={(id) =>
                setDirectHistory((prev) => prev.filter((item) => item.id !== id))
              }
              onClearHistory={() => setDirectHistory([])}
            />
          )}

          {activeView === 'playlists' && (
            <PlaylistsView
              playlists={playlists}
              activePlaylistId={activePlaylist.id}
              onSelectPlaylist={handleSelectPlaylist}
              onDeletePlaylist={handleDeletePlaylist}
              onResetCurated={handleResetCurated}
              onOpenImport={() => {
                setImportInitialUrl(undefined);
                setImportModalOpen(true);
              }}
            />
          )}
        </main>

        {/* Quiet minimal footer */}
        <footer className="border-t border-slate-200/70 dark:border-white/[0.06] py-4 px-4 sm:px-6 text-xs text-slate-500 dark:text-slate-500">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
            <span>NetPlayer IPTV · Adaptive HLS, M3U Playlists, EPG & Direct Stream Console</span>
            <span>Shortcuts: Space Play/Pause · ←/→ Seek 10s · ↑/↓ Channel · M Mute · T Theater · F Fullscreen</span>
          </div>
        </footer>
      </div>

      {/* Transient non-blocking confirmation toast */}
      {statusToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 studio-glass rounded-xl px-4 py-2.5 text-sm font-medium text-slate-900 dark:text-white shadow-xl"
        >
          {statusToast}
        </div>
      )}

      <ImportM3UModal
        open={importModalOpen}
        initialUrl={importInitialUrl}
        onClose={() => setImportModalOpen(false)}
        onImportChannels={handleImportChannels}
      />
    </div>
  );
}

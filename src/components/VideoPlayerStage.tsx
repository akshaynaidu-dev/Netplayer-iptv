import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  AlertTriangle,
  Captions,
  FastForward,
  Headphones,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  Radio,
  RectangleHorizontal,
  RefreshCw,
  Rewind,
  Settings2,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AspectRatioMode,
  AudioTrackOption,
  Channel,
  QualityLevel,
  SubtitleTrackOption,
} from '../types/iptv';
import { STUDIO_BACKDROP_URL } from '../data/curatedChannels';
import { detectMediaSource, formatBitrate, formatDuration } from '../utils/mediaDetector';

interface VideoPlayerStageProps {
  channel: Channel | null;
  directOverride?: { title: string; url: string } | null;
  theaterMode: boolean;
  onToggleTheaterMode: () => void;
  onPrevChannel?: () => void;
  onNextChannel?: () => void;
  onOpenImport?: () => void;
}

type PlaybackStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

export function VideoPlayerStage({
  channel,
  directOverride,
  theaterMode,
  onToggleTheaterMode,
  onPrevChannel,
  onNextChannel,
  onOpenImport,
}: VideoPlayerStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const controlsTimerRef = useRef<number | null>(null);
  const tapTimerRef = useRef<{ left: number | null; right: number | null }>({
    left: null,
    right: null,
  });

  const activeTitle = directOverride?.title || channel?.name || 'No Signal Selected';
  const activeUrl = directOverride?.url || channel?.url || '';
  const activeArtwork = channel?.artworkUrl || STUDIO_BACKDROP_URL;

  const detected = useMemo(() => {
    if (!activeUrl) return { kind: 'invalid' as const, url: '' };
    const result = detectMediaSource(activeUrl, true);
    if (!directOverride && channel?.mediaKind) {
      return { ...result, kind: channel.mediaKind };
    }
    return result;
  }, [activeUrl, channel?.mediaKind, directOverride]);

  const [status, setStatus] = useState<PlaybackStatus>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLiveStream, setIsLiveStream] = useState(Boolean(channel?.isLive));
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [aspectRatio, setAspectRatio] = useState<AspectRatioMode>('contain');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [qualityLevels, setQualityLevels] = useState<QualityLevel[]>([]);
  const [activeQuality, setActiveQuality] = useState<number>(-1);
  const [currentHeight, setCurrentHeight] = useState<number | null>(null);

  const [audioTracks, setAudioTracks] = useState<AudioTrackOption[]>([]);
  const [activeAudioTrack, setActiveAudioTrack] = useState<number>(0);

  const [subtitleTracks, setSubtitleTracks] = useState<SubtitleTrackOption[]>([]);
  const [activeSubtitleTrack, setActiveSubtitleTrack] = useState<number>(-1);

  const [seekFlash, setSeekFlash] = useState<{ side: 'left' | 'right'; delta: number; key: number } | null>(
    null,
  );

  const getMediaElement = useCallback((): HTMLMediaElement | null => {
    if (detected.kind === 'audio') return audioRef.current;
    return videoRef.current;
  }, [detected.kind]);

  const revealControls = useCallback(() => {
    setControlsVisible(true);
    if (controlsTimerRef.current) {
      window.clearTimeout(controlsTimerRef.current);
    }
    controlsTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false);
    }, 3200);
  }, []);

  const togglePlayPause = useCallback(() => {
    const media = getMediaElement();
    if (!media) return;
    if (media.paused) {
      media.play().catch(() => {
        setMuted(true);
        media.muted = true;
        media.play().catch(() => {});
      });
    } else {
      media.pause();
    }
    revealControls();
  }, [getMediaElement, revealControls]);

  const seekBy = useCallback(
    (deltaSeconds: number, flashSide?: 'left' | 'right') => {
      const media = getMediaElement();
      if (!media || !Number.isFinite(media.currentTime)) return;
      const maxTime = Number.isFinite(media.duration) && media.duration > 0 ? media.duration : Infinity;
      media.currentTime = Math.min(maxTime, Math.max(0, media.currentTime + deltaSeconds));
      if (flashSide) {
        setSeekFlash({ side: flashSide, delta: deltaSeconds, key: Date.now() });
      }
      revealControls();
    },
    [getMediaElement, revealControls],
  );

  // Upgraded NetPlayer double-tap / double-click seek zones (-10s left / +10s right)
  const handleSeekZoneClick = (side: 'left' | 'right') => {
    const delta = side === 'left' ? -10 : 10;
    const existing = tapTimerRef.current[side];
    if (existing) {
      window.clearTimeout(existing);
      tapTimerRef.current[side] = null;
      seekBy(delta, side);
    } else {
      tapTimerRef.current[side] = window.setTimeout(() => {
        tapTimerRef.current[side] = null;
        togglePlayPause();
      }, 260);
    }
  };

  // Mount & configure HLS / direct video / audio engine
  useEffect(() => {
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    setErrorMsg(null);
    setQualityLevels([]);
    setActiveQuality(-1);
    setCurrentHeight(null);
    setAudioTracks([]);
    setActiveAudioTrack(0);
    setSubtitleTracks([]);
    setActiveSubtitleTrack(-1);
    setCurrentTime(0);
    setDuration(0);
    setSettingsOpen(false);

    if (!activeUrl || detected.kind === 'invalid') {
      setStatus('idle');
      return;
    }

    if (detected.kind === 'youtube') {
      setStatus('playing');
      setIsLiveStream(false);
      return;
    }

    const media = detected.kind === 'audio' ? audioRef.current : videoRef.current;
    if (!media) return;

    setStatus('loading');
    setIsLiveStream(Boolean(channel?.isLive) || detected.kind === 'hls' || detected.kind === 'audio');
    media.volume = volume;
    media.muted = muted;

    const onPlaying = () => {
      setStatus('playing');
      setErrorMsg(null);
    };
    const onPause = () => {
      setStatus((prev) => (prev === 'error' ? prev : 'paused'));
    };
    const onWaiting = () => {
      setStatus((prev) => (prev === 'error' ? prev : 'loading'));
    };
    const onTimeUpdate = () => {
      setCurrentTime(media.currentTime || 0);
      if (Number.isFinite(media.duration) && media.duration > 0) {
        setDuration(media.duration);
      }
    };
    const onLoadedMetadata = () => {
      if (Number.isFinite(media.duration) && media.duration > 0 && media.duration !== Infinity) {
        setDuration(media.duration);
        if (detected.kind === 'video') setIsLiveStream(false);
      } else {
        setIsLiveStream(true);
      }
    };
    const onMediaError = () => {
      setStatus('error');
      setErrorMsg(
        'This stream could not be played. The broadcast server may be offline, geo-restricted, or blocking cross-origin playback.',
      );
    };

    media.addEventListener('playing', onPlaying);
    media.addEventListener('pause', onPause);
    media.addEventListener('waiting', onWaiting);
    media.addEventListener('timeupdate', onTimeUpdate);
    media.addEventListener('loadedmetadata', onLoadedMetadata);
    media.addEventListener('error', onMediaError);

    const attemptAutoplay = () => {
      media.play().catch(() => {
        // Browser autoplay policy fallback: retry muted so video still begins smoothly
        media.muted = true;
        setMuted(true);
        media.play().catch(() => {
          setStatus('paused');
        });
      });
    };

    if (detected.kind === 'hls' && videoRef.current) {
      if (Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
          backBufferLength: 60,
        });
        hlsRef.current = hls;

        hls.loadSource(activeUrl);
        hls.attachMedia(videoRef.current);

        hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
          const levels: QualityLevel[] = [
            { index: -1, label: 'Auto' },
            ...data.levels
              .map((lvl, idx) => ({
                index: idx,
                height: lvl.height,
                bitrate: lvl.bitrate,
                label: lvl.height ? `${lvl.height}p` : `Level ${idx + 1}`,
              }))
              .sort((a, b) => (b.height || 0) - (a.height || 0)),
          ];
          setQualityLevels(levels);
          attemptAutoplay();
        });

        hls.on(Hls.Events.LEVEL_SWITCHED, (_event, data) => {
          const lvl = hls.levels[data.level];
          if (lvl?.height) setCurrentHeight(lvl.height);
        });

        hls.on(Hls.Events.LEVEL_LOADED, (_event, data) => {
          if (data.details) {
            setIsLiveStream(Boolean(data.details.live));
          }
        });

        hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, (_event, data) => {
          const tracks: AudioTrackOption[] = data.audioTracks.map((t, idx) => ({
            index: idx,
            name: t.name || t.lang || `Audio ${idx + 1}`,
            lang: t.lang,
          }));
          setAudioTracks(tracks);
          setActiveAudioTrack(hls.audioTrack >= 0 ? hls.audioTrack : 0);
        });

        hls.on(Hls.Events.SUBTITLE_TRACKS_UPDATED, (_event, data) => {
          const subs: SubtitleTrackOption[] = [
            { index: -1, name: 'Off' },
            ...data.subtitleTracks.map((t, idx) => ({
              index: idx,
              name: t.name || t.lang || `Track ${idx + 1}`,
              lang: t.lang,
            })),
          ];
          setSubtitleTracks(subs);
          setActiveSubtitleTrack(hls.subtitleTrack);
        });

        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (!data.fatal) return;
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            setStatus('error');
            setErrorMsg(
              'Stream network signal lost or blocked by the upstream host. Try retrying or switching channels.',
            );
          } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            hls.recoverMediaError();
          } else {
            hls.destroy();
            setStatus('error');
            setErrorMsg('Fatal playback error on this HLS stream.');
          }
        });
      } else if (videoRef.current.canPlayType('application/vnd.apple.mpegurl')) {
        videoRef.current.src = activeUrl;
        attemptAutoplay();
      } else {
        setStatus('error');
        setErrorMsg('Your browser does not support HLS playback.');
      }
    } else {
      media.src = activeUrl;
      media.load();
      attemptAutoplay();
    }

    return () => {
      media.removeEventListener('playing', onPlaying);
      media.removeEventListener('pause', onPause);
      media.removeEventListener('waiting', onWaiting);
      media.removeEventListener('timeupdate', onTimeUpdate);
      media.removeEventListener('loadedmetadata', onLoadedMetadata);
      media.removeEventListener('error', onMediaError);
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      media.pause();
      media.removeAttribute('src');
      media.load();
    };
  }, [activeUrl, detected.kind, channel?.isLive, retryNonce]);

  // Sync volume & mute
  useEffect(() => {
    const media = getMediaElement();
    if (!media) return;
    media.volume = volume;
    media.muted = muted;
  }, [volume, muted, getMediaElement]);

  // Sync playback rate
  useEffect(() => {
    const media = getMediaElement();
    if (!media) return;
    media.playbackRate = playbackRate;
  }, [playbackRate, getMediaElement]);

  // Fullscreen change listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Keyboard shortcuts when focus is not inside a text input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === ' ' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        togglePlayPause();
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        setMuted((prev) => !prev);
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key.toLowerCase() === 't') {
        e.preventDefault();
        onToggleTheaterMode();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekBy(-10, 'left');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekBy(10, 'right');
      } else if (e.key === 'ArrowUp' && onPrevChannel) {
        e.preventDefault();
        onPrevChannel();
      } else if (e.key === 'ArrowDown' && onNextChannel) {
        e.preventDefault();
        onNextChannel();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlayPause, seekBy, onToggleTheaterMode, onPrevChannel, onNextChannel]);

  const toggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen?.().catch(() => {});
    }
  };

  const togglePictureInPicture = async () => {
    const video = videoRef.current;
    if (!video || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // Ignore PiP rejection when video has not loaded frames yet
    }
  };

  const handleQualityChange = (levelIndex: number) => {
    setActiveQuality(levelIndex);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIndex;
    }
  };

  const handleAudioTrackChange = (trackIndex: number) => {
    setActiveAudioTrack(trackIndex);
    if (hlsRef.current) {
      hlsRef.current.audioTrack = trackIndex;
    }
  };

  const handleSubtitleChange = (trackIndex: number) => {
    setActiveSubtitleTrack(trackIndex);
    if (hlsRef.current) {
      hlsRef.current.subtitleTrack = trackIndex;
    }
  };

  const handleJumpToLive = () => {
    const media = getMediaElement();
    if (!media) return;
    if (hlsRef.current?.liveSyncPosition) {
      media.currentTime = hlsRef.current.liveSyncPosition;
    } else if (media.seekable.length > 0) {
      media.currentTime = media.seekable.end(media.seekable.length - 1);
    }
    if (media.paused) {
      media.play().catch(() => {});
    }
  };

  const videoObjectClass =
    aspectRatio === 'cover'
      ? 'object-cover'
      : aspectRatio === '16:9'
        ? 'object-fill aspect-video'
        : aspectRatio === '4:3'
          ? 'object-contain aspect-[4/3] mx-auto'
          : 'object-contain';

  const hudVisible = controlsVisible || status !== 'playing' || settingsOpen || detected.kind === 'audio';

  return (
    <div
      ref={containerRef}
      data-testid="video-player-stage"
      onMouseMove={revealControls}
      onMouseLeave={() => {
        if (status === 'playing' && !settingsOpen) setControlsVisible(false);
      }}
      className={`player-cinema-frame group relative w-full overflow-hidden rounded-2xl select-none ${
        theaterMode ? 'aspect-[21/10] max-h-[76vh]' : 'aspect-video'
      }`}
    >
      {/* YouTube Embed Mode (preserved & upgraded from original NetPlayer) */}
      {detected.kind === 'youtube' && detected.youtubeId ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${detected.youtubeId}?autoplay=1&rel=0`}
          title={`${activeTitle} — YouTube stream`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          className="h-full w-full border-0 bg-black"
        />
      ) : detected.kind === 'audio' ? (
        /* Dedicated Live Audio / Radio Studio Visualizer Stage */
        <div className="relative h-full w-full overflow-hidden">
          <img
            src={activeArtwork}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover opacity-45 scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#05080f] via-[#070b14]/75 to-[#070b14]/45" />
          <audio ref={audioRef} playsInline className="hidden" />
          <div className="absolute inset-0 flex flex-col items-center justify-center px-6 pb-16 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 text-teal-300">
              <Headphones className="h-7 w-7" aria-hidden="true" />
            </div>
            <p className="text-xs font-medium tracking-wide text-teal-300">
              Live Audio Broadcast
            </p>
            <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-white max-w-xl">
              {activeTitle}
            </h2>
            {channel?.description && (
              <p className="mt-2 max-w-md text-sm text-slate-300">{channel.description}</p>
            )}
            <div className="mt-6 flex h-8 items-end gap-1.5" aria-hidden="true">
              {[0.65, 1, 0.78, 0.92, 0.55].map((h, i) => (
                <span
                  key={i}
                  className={`w-1.5 rounded-full bg-teal-400 transition-opacity ${
                    status === 'playing' ? 'eq-bar opacity-95' : 'opacity-35'
                  }`}
                  style={{ height: `${Math.round(h * 28)}px` }}
                />
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Primary Adaptive HLS & Direct Video Surface */
        <div className="relative h-full w-full bg-black flex items-center justify-center">
          {/* Ambient poster visible while buffering or idle */}
          {status !== 'playing' && (
            <>
              <img
                src={activeArtwork}
                alt=""
                referrerPolicy="no-referrer"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/50" />
            </>
          )}

          <video
            ref={videoRef}
            playsInline
            className={`relative z-10 h-full w-full ${videoObjectClass}`}
          />

          {/* Upgraded NetPlayer Double-Tap Seek Zones (-10s Left / +10s Right) */}
          {status !== 'error' && activeUrl && (
            <>
              <button
                type="button"
                aria-label="Play or pause, double-click to rewind 10 seconds"
                onClick={() => handleSeekZoneClick('left')}
                className="absolute left-0 top-12 bottom-16 z-20 w-[34%] bg-transparent focus-visible:outline-none"
              />
              <button
                type="button"
                aria-label="Play or pause, double-click to skip forward 10 seconds"
                onClick={() => handleSeekZoneClick('right')}
                className="absolute right-0 top-12 bottom-16 z-20 w-[34%] bg-transparent focus-visible:outline-none"
              />
              <button
                type="button"
                aria-label="Toggle playback"
                onClick={togglePlayPause}
                className="absolute left-[34%] right-[34%] top-12 bottom-16 z-20 bg-transparent focus-visible:outline-none"
              />
            </>
          )}

          {/* Double-tap seek feedback badge */}
          {seekFlash && (
            <div
              key={seekFlash.key}
              aria-live="polite"
              className={`seek-flash-badge pointer-events-none absolute top-1/2 -translate-y-1/2 z-30 flex items-center gap-1.5 rounded-full bg-black/75 px-4 py-2 text-sm font-mono-tabular font-semibold text-white backdrop-blur-md border border-white/15 ${
                seekFlash.side === 'left' ? 'left-[14%]' : 'right-[14%]'
              }`}
            >
              {seekFlash.delta < 0 ? (
                <Rewind className="h-4 w-4 text-teal-400" />
              ) : (
                <FastForward className="h-4 w-4 text-teal-400" />
              )}
              <span>{seekFlash.delta > 0 ? `+${seekFlash.delta}s` : `${seekFlash.delta}s`}</span>
            </div>
          )}
        </div>
      )}

      {/* Top Overlay Telemetry Scrim (Channel Title + Live State) */}
      {detected.kind !== 'youtube' && (
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-4 bg-gradient-to-b from-black/80 via-black/40 to-transparent px-4 sm:px-5 pt-4 pb-10 transition-opacity duration-200 ${
            hudVisible ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              {channel?.number && (
                <span className="font-mono-tabular text-teal-300 font-semibold">
                  CH {channel.number}
                </span>
              )}
              {channel?.category && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{channel.category}</span>
                </>
              )}
              {(currentHeight || channel?.resolution) && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">
                    {currentHeight ? `${currentHeight}p` : channel?.resolution}
                  </span>
                </>
              )}
              {isLiveStream && status === 'playing' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                    Live
                  </span>
                </>
              )}
            </div>
            <p className="mt-0.5 truncate font-display text-base sm:text-lg font-semibold text-white">
              {activeTitle}
            </p>
          </div>
        </div>
      )}

      {/* Loading Indicator Overlay */}
      {status === 'loading' && detected.kind !== 'youtube' && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/20 border-t-teal-400" />
          <p className="text-xs font-medium text-slate-200 tracking-wide">
            Tuning broadcast stream…
          </p>
        </div>
      )}

      {/* Empty / Idle Overlay */}
      {status === 'idle' && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center p-6 text-center">
          <Radio className="h-9 w-9 text-teal-400 mb-3" aria-hidden="true" />
          <h2 className="font-display text-xl font-semibold text-white">
            Select a channel or import an M3U playlist
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-slate-300">
            Pick any channel from the directory or paste a direct stream link to begin playback.
          </p>
          {onOpenImport && (
            <button
              type="button"
              onClick={onOpenImport}
              className="mt-4 rounded-lg bg-teal-400 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-teal-300 transition-colors"
            >
              Import M3U Playlist
            </button>
          )}
        </div>
      )}

      {/* Actionable Stream Error Recovery Overlay */}
      {status === 'error' && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/75 backdrop-blur-sm p-6 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-300 mb-3">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="font-display text-lg font-semibold text-white">
            Stream signal unavailable
          </h3>
          <p className="mt-1.5 max-w-md text-sm text-slate-300">
            {errorMsg || 'Unable to decode this stream right now.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setRetryNonce((n) => n + 1)}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-400 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-teal-300 transition-colors"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Retry Stream</span>
            </button>
            {onNextChannel && (
              <button
                type="button"
                onClick={onNextChannel}
                className="inline-flex items-center gap-2 rounded-lg bg-white/10 border border-white/15 px-4 py-2 text-sm font-medium text-white hover:bg-white/15 transition-colors"
              >
                <SkipForward className="h-4 w-4" aria-hidden="true" />
                <span>Next Channel</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Custom Cinema Bottom Control Bar */}
      {detected.kind !== 'youtube' && activeUrl && (
        <div
          className={`absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/95 via-black/70 to-transparent px-3 sm:px-5 pb-3 pt-10 transition-opacity duration-200 ${
            hudVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          {/* Scrubbing timeline for seekable / VOD streams */}
          {!isLiveStream && duration > 0 && (
            <div className="mb-2.5 flex items-center gap-3">
              <span className="font-mono-tabular text-[11px] text-slate-300">
                {formatDuration(currentTime)}
              </span>
              <input
                type="range"
                aria-label="Seek timeline"
                min={0}
                max={duration}
                step={0.5}
                value={Math.min(currentTime, duration)}
                onChange={(e) => {
                  const media = getMediaElement();
                  const next = Number(e.target.value);
                  if (media) media.currentTime = next;
                  setCurrentTime(next);
                }}
                className="studio-range flex-1"
              />
              <span className="font-mono-tabular text-[11px] text-slate-400">
                {formatDuration(duration)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            {/* Left playback controls */}
            <div className="flex items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={togglePlayPause}
                aria-label={status === 'playing' ? 'Pause playback' : 'Play stream'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white hover:bg-white/12 transition-colors"
              >
                {status === 'playing' ? (
                  <Pause className="h-4.5 w-4.5" />
                ) : (
                  <Play className="h-4.5 w-4.5 fill-current" />
                )}
              </button>

              {onPrevChannel && (
                <button
                  type="button"
                  onClick={onPrevChannel}
                  aria-label="Previous channel"
                  className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 hover:bg-white/12 transition-colors"
                >
                  <SkipBack className="h-4 w-4" />
                </button>
              )}

              {onNextChannel && (
                <button
                  type="button"
                  onClick={onNextChannel}
                  aria-label="Next channel"
                  className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 hover:bg-white/12 transition-colors"
                >
                  <SkipForward className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => seekBy(-10, 'left')}
                aria-label="Rewind 10 seconds"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 hover:bg-white/12 transition-colors"
              >
                <Rewind className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => seekBy(10, 'right')}
                aria-label="Forward 10 seconds"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 hover:bg-white/12 transition-colors"
              >
                <FastForward className="h-4 w-4" />
              </button>

              {/* Volume control */}
              <div className="flex items-center gap-1.5 ml-1">
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted || volume === 0 ? 'Unmute audio' : 'Mute audio'}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 hover:bg-white/12 transition-colors"
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="h-4 w-4 text-rose-300" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
                <input
                  type="range"
                  aria-label="Volume level"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setVolume(val);
                    if (val > 0 && muted) setMuted(false);
                  }}
                  className="studio-range hidden sm:block w-20"
                />
              </div>

              {isLiveStream && (
                <button
                  type="button"
                  onClick={handleJumpToLive}
                  className="ml-1 inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-white/10 transition-colors whitespace-nowrap"
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      status === 'playing' ? 'bg-emerald-400' : 'bg-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span>Live Edge</span>
                </button>
              )}
            </div>

            {/* Right stream controls: Audio Tracks, Subtitles, Quality/Settings, PiP, Theater, Fullscreen */}
            <div className="relative flex items-center gap-1">
              {/* Upgraded NetPlayer Multi-Audio Track Picker */}
              {audioTracks.length > 1 && (
                <label className="hidden md:inline-flex items-center gap-1.5 rounded-lg bg-white/10 border border-white/15 px-2 py-1 text-xs text-slate-100">
                  <span className="sr-only">Audio track</span>
                  <select
                    aria-label="Select audio track"
                    value={activeAudioTrack}
                    onChange={(e) => handleAudioTrackChange(Number(e.target.value))}
                    className="bg-transparent text-xs font-medium text-white outline-none cursor-pointer"
                  >
                    {audioTracks.map((track) => (
                      <option key={track.index} value={track.index} className="bg-slate-900 text-white">
                        {track.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {/* Subtitles toggle if available */}
              {subtitleTracks.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    handleSubtitleChange(activeSubtitleTrack >= 0 ? -1 : subtitleTracks[1].index)
                  }
                  aria-label={activeSubtitleTrack >= 0 ? 'Disable captions' : 'Enable captions'}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                    activeSubtitleTrack >= 0
                      ? 'bg-teal-400/20 text-teal-300'
                      : 'text-slate-200 hover:bg-white/12'
                  }`}
                >
                  <Captions className="h-4 w-4" />
                </button>
              )}

              {/* Stream Settings Popover (Quality, Aspect Ratio, Speed, Audio on mobile) */}
              <button
                type="button"
                onClick={() => setSettingsOpen((prev) => !prev)}
                aria-label="Stream quality and playback settings"
                aria-expanded={settingsOpen}
                className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                  settingsOpen ? 'bg-white/15 text-teal-300' : 'text-slate-200 hover:bg-white/12'
                }`}
              >
                <Settings2 className="h-4 w-4" />
              </button>

              {detected.kind !== 'audio' && (
                <button
                  type="button"
                  onClick={togglePictureInPicture}
                  aria-label="Picture in Picture"
                  className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 hover:bg-white/12 transition-colors"
                >
                  <PictureInPicture2 className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                onClick={onToggleTheaterMode}
                aria-label={theaterMode ? 'Exit theater mode' : 'Enter theater mode'}
                className={`hidden lg:inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                  theaterMode ? 'bg-teal-400/20 text-teal-300' : 'text-slate-200 hover:bg-white/12'
                }`}
              >
                <RectangleHorizontal className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 hover:bg-white/12 transition-colors"
              >
                {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
              </button>

              {/* Settings Popover Panel */}
              {settingsOpen && (
                <div className="absolute bottom-12 right-0 z-40 w-64 rounded-xl bg-[#0e141f]/95 backdrop-blur-xl border border-white/15 p-3.5 shadow-2xl text-left text-xs text-slate-200 space-y-3">
                  {qualityLevels.length > 1 && (
                    <div>
                      <p className="mb-1.5 font-medium text-slate-400">Video Quality</p>
                      <div className="flex flex-wrap gap-1.5">
                        {qualityLevels.map((lvl) => (
                          <button
                            key={lvl.index}
                            type="button"
                            onClick={() => handleQualityChange(lvl.index)}
                            className={`rounded-md px-2.5 py-1 font-mono-tabular transition-colors ${
                              activeQuality === lvl.index
                                ? 'bg-teal-400 text-slate-950 font-semibold'
                                : 'bg-white/8 text-slate-200 hover:bg-white/15'
                            }`}
                          >
                            {lvl.label}
                            {lvl.bitrate ? ` · ${formatBitrate(lvl.bitrate)}` : ''}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {audioTracks.length > 1 && (
                    <div>
                      <p className="mb-1.5 font-medium text-slate-400">Audio Track</p>
                      <div className="flex flex-wrap gap-1.5">
                        {audioTracks.map((t) => (
                          <button
                            key={t.index}
                            type="button"
                            onClick={() => handleAudioTrackChange(t.index)}
                            className={`rounded-md px-2.5 py-1 transition-colors ${
                              activeAudioTrack === t.index
                                ? 'bg-teal-400 text-slate-950 font-semibold'
                                : 'bg-white/8 text-slate-200 hover:bg-white/15'
                            }`}
                          >
                            {t.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="mb-1.5 font-medium text-slate-400">Aspect Fit</p>
                    <div className="grid grid-cols-4 gap-1">
                      {(['contain', 'cover', '16:9', '4:3'] as AspectRatioMode[]).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setAspectRatio(mode)}
                          className={`rounded-md py-1 text-center font-medium transition-colors ${
                            aspectRatio === mode
                              ? 'bg-teal-400 text-slate-950 font-semibold'
                              : 'bg-white/8 text-slate-200 hover:bg-white/15'
                          }`}
                        >
                          {mode === 'contain' ? 'Fit' : mode === 'cover' ? 'Fill' : mode}
                        </button>
                      ))}
                    </div>
                  </div>

                  {!isLiveStream && (
                    <div>
                      <p className="mb-1.5 font-medium text-slate-400">Playback Speed</p>
                      <div className="grid grid-cols-4 gap-1">
                        {[0.75, 1, 1.25, 1.5].map((rate) => (
                          <button
                            key={rate}
                            type="button"
                            onClick={() => setPlaybackRate(rate)}
                            className={`rounded-md py-1 text-center font-mono-tabular transition-colors ${
                              playbackRate === rate
                                ? 'bg-teal-400 text-slate-950 font-semibold'
                                : 'bg-white/8 text-slate-200 hover:bg-white/15'
                            }`}
                          >
                            {rate}x
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

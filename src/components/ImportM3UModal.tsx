import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { DownloadCloud, FileText, Globe, Loader2, PlusCircle, Upload, X } from 'lucide-react';
import type { Channel } from '../types/iptv';
import { GITHUB_INDIA_IPTV_PRESET, SAMPLE_M3U_SNIPPET } from '../data/curatedChannels';
import { isSafeMediaUrl, makeMonogram, normalizeCategory, parseM3U } from '../utils/m3uParser';

type ImportTab = 'url' | 'paste' | 'file' | 'manual';

interface ImportM3UModalProps {
  open: boolean;
  initialUrl?: string;
  onClose: () => void;
  onImportChannels: (payload: {
    playlistName: string;
    channels: Channel[];
    sourceType: 'url' | 'file' | 'paste' | 'manual';
    sourceUrl?: string;
    mode: 'new' | 'append';
  }) => void;
}

export function ImportM3UModal({
  open,
  initialUrl,
  onClose,
  onImportChannels,
}: ImportM3UModalProps) {
  const [activeTab, setActiveTab] = useState<ImportTab>('url');
  const [importMode, setImportMode] = useState<'new' | 'append'>('new');
  const [playlistName, setPlaylistName] = useState('');

  // Remote URL state
  const [remoteUrl, setRemoteUrl] = useState('');
  const [isFetching, setIsFetching] = useState(false);

  // Paste & File state
  const [rawM3uText, setRawM3uText] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  // Manual single channel state
  const [manualName, setManualName] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const [manualCategory, setManualCategory] = useState('General');
  const [manualCountry, setManualCountry] = useState('');

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMessage(null);
    if (initialUrl) {
      setActiveTab('url');
      setRemoteUrl(initialUrl);
    }
  }, [open, initialUrl]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const parsedPreview = useMemo(() => {
    if (!rawM3uText.trim()) return { channels: [], skippedCount: 0 };
    return parseM3U(rawM3uText);
  }, [rawM3uText]);

  if (!open) return null;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setErrorMessage(null);
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);
    if (!playlistName.trim()) {
      setPlaylistName(file.name.replace(/\.(m3u8?|txt)$/i, ''));
    }
    const reader = new FileReader();
    reader.onload = () => {
      setRawM3uText(typeof reader.result === 'string' ? reader.result : '');
    };
    reader.onerror = () => {
      setErrorMessage('Could not read the selected file.');
    };
    reader.readAsText(file);
  };

  const fetchAndImportRemoteUrl = async (targetUrl: string, fallbackName?: string) => {
    setErrorMessage(null);
    const trimmed = targetUrl.trim();
    if (!trimmed) {
      setErrorMessage('Please enter an M3U or M3U8 playlist URL.');
      return;
    }
    if (!isSafeMediaUrl(trimmed)) {
      setErrorMessage('Only http:// and https:// playlist URLs are allowed.');
      return;
    }

    setIsFetching(true);
    try {
      const res = await fetch(`/api/fetch-playlist?url=${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || 'Could not fetch remote playlist.');
        return;
      }
      const parsed = parseM3U(data.content || '');
      if (parsed.channels.length === 0) {
        setErrorMessage('No playable channels were found in that playlist.');
        return;
      }
      const derivedName =
        playlistName.trim() ||
        fallbackName ||
        new URL(trimmed).hostname.replace(/^www\./, '') + ' IPTV';

      onImportChannels({
        playlistName: derivedName,
        channels: parsed.channels,
        sourceType: 'url',
        sourceUrl: trimmed,
        mode: importMode,
      });
      setPlaylistName('');
      onClose();
    } catch {
      setErrorMessage('Network error while fetching the remote playlist.');
    } finally {
      setIsFetching(false);
    }
  };

  const handleFetchIndiaGitHub = () => {
    setRemoteUrl(GITHUB_INDIA_IPTV_PRESET.url);
    if (!playlistName.trim()) {
      setPlaylistName(GITHUB_INDIA_IPTV_PRESET.playlistName);
    }
    void fetchAndImportRemoteUrl(
      GITHUB_INDIA_IPTV_PRESET.url,
      GITHUB_INDIA_IPTV_PRESET.playlistName,
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (activeTab === 'url') {
      await fetchAndImportRemoteUrl(remoteUrl);
      return;
    }

    if (activeTab === 'paste' || activeTab === 'file') {
      if (!rawM3uText.trim()) {
        setErrorMessage(
          activeTab === 'file'
            ? 'Please choose a local .m3u or .m3u8 playlist file.'
            : 'Please paste M3U playlist content first.',
        );
        return;
      }
      if (parsedPreview.channels.length === 0) {
        setErrorMessage('No valid http:// or https:// stream URLs were detected.');
        return;
      }
      onImportChannels({
        playlistName:
          playlistName.trim() ||
          (uploadedFileName ? uploadedFileName.replace(/\.(m3u8?|txt)$/i, '') : 'Custom IPTV Lineup'),
        channels: parsedPreview.channels,
        sourceType: activeTab,
        mode: importMode,
      });
      setRawM3uText('');
      setPlaylistName('');
      setUploadedFileName(null);
      onClose();
      return;
    }

    // Manual single channel tab
    if (!manualName.trim()) {
      setErrorMessage('Please enter a channel name.');
      return;
    }
    if (!isSafeMediaUrl(manualUrl)) {
      setErrorMessage('Please enter a valid https:// or http:// stream URL.');
      return;
    }

    const newChannel: Channel = {
      id: `ch-manual-${Date.now()}`,
      number: '901',
      name: manualName.trim(),
      url: manualUrl.trim(),
      category: normalizeCategory(manualCategory),
      country: manualCountry.trim() || undefined,
      resolution: manualUrl.includes('.m3u8') ? 'HLS Adaptive' : 'HD',
      monogram: makeMonogram(manualName.trim()),
      accentHue: 174,
      isLive: true,
    };

    onImportChannels({
      playlistName: playlistName.trim() || 'Custom Channels',
      channels: [newChannel],
      sourceType: 'manual',
      mode: 'append',
    });
    setManualName('');
    setManualUrl('');
    setManualCountry('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="studio-panel w-full max-w-2xl rounded-2xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 px-6 py-4">
          <h2
            id="import-modal-title"
            className="font-display text-lg font-bold text-slate-900 dark:text-white"
          >
            Import IPTV Channels
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close import modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Source Tabs */}
        <div
          role="tablist"
          aria-label="Playlist import method"
          className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 border-b border-slate-200 dark:border-white/10 bg-slate-100/70 dark:bg-white/[0.02] px-6 py-3"
        >
          {[
            { id: 'url' as const, label: 'From URL', icon: Globe },
            { id: 'paste' as const, label: 'Paste M3U', icon: FileText },
            { id: 'file' as const, label: 'Upload File', icon: Upload },
            { id: 'manual' as const, label: 'Single Channel', icon: PlusCircle },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(tab.id);
                  setErrorMessage(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-teal-600 dark:bg-teal-400 text-white dark:text-slate-950 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/8'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          {activeTab !== 'manual' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="playlist-name-input"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Playlist Name
                </label>
                <input
                  id="playlist-name-input"
                  type="text"
                  value={playlistName}
                  onChange={(e) => setPlaylistName(e.target.value)}
                  placeholder="e.g. India Free IPTV"
                  className="w-full rounded-xl bg-slate-100 dark:bg-white/[0.05] border border-slate-300/80 dark:border-white/12 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-teal-500 dark:focus:border-teal-400 focus:outline-none"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Import Behavior
                </span>
                <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 dark:bg-white/[0.04] p-1 border border-slate-200 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setImportMode('new')}
                    className={`rounded-lg py-1.5 text-xs font-medium transition-colors ${
                      importMode === 'new'
                        ? 'bg-white dark:bg-white/12 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    New Playlist
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode('append')}
                    className={`rounded-lg py-1.5 text-xs font-medium transition-colors ${
                      importMode === 'append'
                        ? 'bg-white dark:bg-white/12 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Add to Active
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Tab 1: Fetch Remote M3U URL + Free GitHub India IPTV Preset */}
          {activeTab === 'url' && (
            <div className="space-y-4">
              {/* Featured Free GitHub India IPTV Preset */}
              <div className="rounded-xl border border-slate-200 dark:border-white/12 bg-slate-100/75 dark:bg-white/[0.03] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                <div className="min-w-0">
                  <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {GITHUB_INDIA_IPTV_PRESET.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    {GITHUB_INDIA_IPTV_PRESET.sourceLabel}
                  </p>
                  <p className="mt-1 truncate font-mono-tabular text-[11px] text-slate-500 dark:text-slate-500">
                    {GITHUB_INDIA_IPTV_PRESET.url}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isFetching}
                  onClick={handleFetchIndiaGitHub}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-600 dark:bg-teal-400 px-3.5 py-2 text-xs font-semibold text-white dark:text-slate-950 hover:bg-teal-700 dark:hover:bg-teal-300 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                >
                  {isFetching ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <DownloadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{isFetching ? 'Fetching…' : 'Fetch India IPTV'}</span>
                </button>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="m3u-remote-url"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Or Enter Any Remote M3U / M3U8 URL
                </label>
                <input
                  id="m3u-remote-url"
                  type="url"
                  value={remoteUrl}
                  onChange={(e) => {
                    setRemoteUrl(e.target.value);
                    setErrorMessage(null);
                  }}
                  placeholder="https://iptv-org.github.io/iptv/countries/in.m3u"
                  className="w-full rounded-xl bg-slate-100 dark:bg-white/[0.05] border border-slate-300/80 dark:border-white/12 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-teal-500 dark:focus:border-teal-400 focus:outline-none"
                />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Fetched securely via NetPlayer’s server proxy to bypass browser CORS restrictions while validating public stream hosts.
                </p>
              </div>
            </div>
          )}

          {/* Tab 2: Paste Raw M3U */}
          {activeTab === 'paste' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="m3u-textarea"
                  className="text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Extended M3U / M3U8 Content
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setRawM3uText(SAMPLE_M3U_SNIPPET);
                    if (!playlistName.trim()) setPlaylistName('Sample Broadcast Pack');
                    setErrorMessage(null);
                  }}
                  className="text-xs font-medium text-teal-600 dark:text-teal-400 hover:underline"
                >
                  Insert Sample M3U
                </button>
              </div>
              <textarea
                id="m3u-textarea"
                rows={7}
                value={rawM3uText}
                onChange={(e) => {
                  setRawM3uText(e.target.value);
                  setErrorMessage(null);
                }}
                placeholder={'#EXTM3U\n#EXTINF:-1 group-title="News",Channel Name\nhttps://example.com/live/stream.m3u8'}
                className="w-full rounded-xl bg-slate-100 dark:bg-white/[0.05] border border-slate-300/80 dark:border-white/12 p-3.5 font-mono-tabular text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-500 dark:focus:border-teal-400 focus:outline-none"
              />
              {rawM3uText.trim() && (
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                  Detected {parsedPreview.channels.length} valid channel
                  {parsedPreview.channels.length === 1 ? '' : 's'}
                  {parsedPreview.skippedCount > 0
                    ? ` · ${parsedPreview.skippedCount} skipped`
                    : ''}
                </p>
              )}
            </div>
          )}

          {/* Tab 3: Upload Local .m3u File */}
          {activeTab === 'file' && (
            <div className="space-y-3">
              <label
                htmlFor="m3u-file-upload"
                className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 dark:border-white/20 bg-slate-100/60 dark:bg-white/[0.03] px-6 py-8 text-center cursor-pointer hover:border-teal-500 dark:hover:border-teal-400 transition-colors"
              >
                <Upload className="h-6 w-6 text-teal-600 dark:text-teal-400 mb-2" aria-hidden="true" />
                <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {uploadedFileName || 'Choose an .m3u or .m3u8 file'}
                </span>
                <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Parsed locally in your browser with zero external uploads
                </span>
                <input
                  id="m3u-file-upload"
                  type="file"
                  accept=".m3u,.m3u8,.txt"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
              {parsedPreview.channels.length > 0 && (
                <p className="text-xs text-teal-700 dark:text-teal-300 font-mono-tabular">
                  Ready to import {parsedPreview.channels.length} channels from {uploadedFileName}
                </p>
              )}
            </div>
          )}

          {/* Tab 4: Add Single Channel */}
          {activeTab === 'manual' && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="manual-ch-name"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Channel Name
                  </label>
                  <input
                    id="manual-ch-name"
                    type="text"
                    value={manualName}
                    onChange={(e) => {
                      setManualName(e.target.value);
                      setErrorMessage(null);
                    }}
                    placeholder="e.g. Euro Cinema HD"
                    className="w-full rounded-xl bg-slate-100 dark:bg-white/[0.05] border border-slate-300/80 dark:border-white/12 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-teal-500 dark:focus:border-teal-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="manual-ch-category"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Category
                  </label>
                  <input
                    id="manual-ch-category"
                    type="text"
                    value={manualCategory}
                    onChange={(e) => setManualCategory(e.target.value)}
                    placeholder="News, Cinema, Sports..."
                    className="w-full rounded-xl bg-slate-100 dark:bg-white/[0.05] border border-slate-300/80 dark:border-white/12 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-teal-500 dark:focus:border-teal-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="manual-ch-url"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Stream URL (HLS .m3u8, MP4, or Audio)
                </label>
                <input
                  id="manual-ch-url"
                  type="url"
                  value={manualUrl}
                  onChange={(e) => {
                    setManualUrl(e.target.value);
                    setErrorMessage(null);
                  }}
                  placeholder="https://example.com/live/index.m3u8"
                  className="w-full rounded-xl bg-slate-100 dark:bg-white/[0.05] border border-slate-300/80 dark:border-white/12 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-teal-500 dark:focus:border-teal-400 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="manual-ch-country"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Region / Country (optional)
                </label>
                <input
                  id="manual-ch-country"
                  type="text"
                  value={manualCountry}
                  onChange={(e) => setManualCountry(e.target.value)}
                  placeholder="US, UK, INT..."
                  className="w-full rounded-xl bg-slate-100 dark:bg-white/[0.05] border border-slate-300/80 dark:border-white/12 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-teal-500 dark:focus:border-teal-400 focus:outline-none"
                />
              </div>
            </div>
          )}

          {errorMessage && (
            <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
              {errorMessage}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 dark:border-white/10 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 dark:border-white/12 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isFetching}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-600 dark:bg-teal-400 px-5 py-2 text-sm font-semibold text-white dark:text-slate-950 hover:bg-teal-700 dark:hover:bg-teal-300 disabled:opacity-60 transition-colors"
            >
              {isFetching && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>{activeTab === 'manual' ? 'Add Channel' : 'Import Channels'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

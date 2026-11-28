import { useState } from 'react';
import type { Channel } from '../types/iptv';

interface ChannelMonogramProps {
  channel: Pick<Channel, 'name' | 'monogram' | 'accentHue' | 'logoUrl'>;
  size?: 'sm' | 'md' | 'lg';
}

export function ChannelMonogram({ channel, size = 'md' }: ChannelMonogramProps) {
  const [logoFailed, setLogoFailed] = useState(false);

  const sizeClass =
    size === 'sm'
      ? 'h-8 w-8 text-[11px] rounded-md'
      : size === 'lg'
        ? 'h-12 w-12 text-sm rounded-xl'
        : 'h-9 w-9 text-xs rounded-lg';

  if (channel.logoUrl && !logoFailed) {
    return (
      <div
        className={`${sizeClass} shrink-0 overflow-hidden bg-slate-200/70 dark:bg-slate-800/80 border border-slate-300/60 dark:border-white/10 flex items-center justify-center p-1`}
      >
        <img
          src={channel.logoUrl}
          alt={`${channel.name} logo`}
          referrerPolicy="no-referrer"
          onError={() => setLogoFailed(true)}
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} shrink-0 flex items-center justify-center font-display font-semibold tracking-tight border border-slate-300/70 dark:border-white/10 text-slate-800 dark:text-slate-100`}
      style={{
        background: `linear-gradient(145deg, hsla(${channel.accentHue}, 52%, 45%, 0.22), hsla(${channel.accentHue}, 40%, 24%, 0.14))`,
      }}
    >
      {channel.monogram}
    </div>
  );
}

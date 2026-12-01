import React, { useEffect, useRef, useState } from 'react';
import type { MeetRole } from '@ltvquiz/shared';
import {
  Hand,
  Maximize2,
  Mic,
  MicOff,
  Pin,
  PinOff,
  User,
} from 'lucide-react';
import { Badge } from '../../../components/Badge';

export type MeetLayoutMode = 'grid' | 'spotlight' | 'sidebar';

export interface MeetVideoTile {
  identity: string;
  name: string;
  role?: MeetRole;
  isLocal: boolean;
  isMicOn: boolean;
  isCamOn: boolean;
  isSpeaking: boolean;
  isScreenShare: boolean;
  handRaised?: boolean;
  videoTrack?: any;
  audioTrack?: any;
}

const TrackVideo: React.FC<{ track: any; muted?: boolean; mirrored?: boolean; contain?: boolean }> = ({
  track,
  muted = false,
  mirrored = false,
  contain = false,
}) => {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !track || typeof track.attach !== 'function') return;
    track.attach(el);
    return () => {
      if (typeof track.detach === 'function') track.detach(el);
    };
  }, [track]);

  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      muted={muted}
      className={`w-full h-full ${contain ? 'object-contain bg-black' : 'object-cover'} ${
        mirrored ? '-scale-x-100' : ''
      }`}
    />
  );
};

const TrackAudio: React.FC<{ track: any }> = ({ track }) => {
  const ref = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !track || typeof track.attach !== 'function') return;
    track.attach(el);
    return () => {
      if (typeof track.detach === 'function') track.detach(el);
    };
  }, [track]);
  return <audio ref={ref} autoPlay />;
};

export const MeetParticipantTile: React.FC<{
  tile: MeetVideoTile;
  isPinned: boolean;
  onTogglePin: (key: string) => void;
  compact?: boolean;
  allowFullscreen?: boolean;
}> = ({ tile, isPinned, onTogglePin, compact = false, allowFullscreen = false }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const tileKey = `${tile.identity}:${tile.isScreenShare ? 'screen' : 'cam'}`;

  const handleFullscreen = () => {
    if (containerRef.current?.requestFullscreen) {
      containerRef.current.requestFullscreen().catch(() => {});
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative rounded-2xl border overflow-hidden bg-[var(--color-surface)] flex items-center justify-center ${
        tile.isSpeaking
          ? 'border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/40'
          : 'border-[var(--color-border)]'
      } ${compact ? 'aspect-video min-w-[140px]' : 'aspect-video w-full h-full max-h-full'}`}
    >
      {!tile.isLocal && tile.audioTrack && <TrackAudio track={tile.audioTrack} />}

      {tile.videoTrack && (tile.isCamOn || tile.isScreenShare) ? (
        <TrackVideo
          track={tile.videoTrack}
          muted={tile.isLocal}
          mirrored={tile.isLocal && !tile.isScreenShare}
          contain={tile.isScreenShare}
        />
      ) : (
        <div className="flex flex-col items-center gap-1.5 text-[var(--color-text-secondary)]">
          <div className="w-12 h-12 rounded-full bg-[var(--color-primary)]/15 text-[var(--color-primary-text)] flex items-center justify-center">
            <User size={22} />
          </div>
        </div>
      )}

      {/* Top-left role / hand badge */}
      <div className="absolute top-2 left-2 flex items-center gap-1.5">
        {tile.role === 'host' && <Badge status="purple">Host</Badge>}
        {tile.role === 'cohost' && <Badge status="info">Co-host</Badge>}
        {tile.handRaised && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500 text-white text-[11px] font-bold shadow-xs">
            <Hand size={11} />
            <span>Giơ tay</span>
          </span>
        )}
      </div>

      {/* Bottom overlay */}
      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-2">
        <div className="px-2 py-0.5 rounded-md bg-black/65 text-white text-[11px] font-medium truncate">
          {tile.name}
          {tile.isLocal ? ' (Bạn)' : ''}
          {tile.isScreenShare ? ' • Màn hình' : ''}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {!tile.isScreenShare && (
            <span
              className={`p-1 rounded-md bg-black/65 ${
                tile.isMicOn ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {tile.isMicOn ? <Mic size={12} /> : <MicOff size={12} />}
            </span>
          )}
          {allowFullscreen && tile.isScreenShare && (
            <button
              type="button"
              onClick={handleFullscreen}
              title="Toàn màn hình"
              className="p-1 rounded-md bg-black/65 text-white hover:bg-black/85 cursor-pointer"
            >
              <Maximize2 size={12} />
            </button>
          )}
          <button
            type="button"
            onClick={() => onTogglePin(tileKey)}
            title={isPinned ? 'Bỏ ghim' : 'Ghim'}
            className="p-1 rounded-md bg-black/65 text-white hover:bg-black/85 cursor-pointer"
          >
            {isPinned ? <PinOff size={12} /> : <Pin size={12} />}
          </button>
        </div>
      </div>
    </div>
  );
};

export const MeetVideoGrid: React.FC<{
  tiles: MeetVideoTile[];
  layout: MeetLayoutMode;
  pinnedKey: string | null;
  onTogglePin: (key: string) => void;
}> = ({ tiles, layout, pinnedKey, onTogglePin }) => {
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 9;

  const screenTile = tiles.find((t) => t.isScreenShare);
  const pinnedTile = tiles.find(
    (t) => `${t.identity}:${t.isScreenShare ? 'screen' : 'cam'}` === pinnedKey
  );
  const spotlightTile =
    pinnedTile || screenTile || (layout !== 'grid' ? tiles[0] : undefined);

  if (spotlightTile && (layout !== 'grid' || Boolean(screenTile) || Boolean(pinnedTile))) {
    const spotKey = `${spotlightTile.identity}:${spotlightTile.isScreenShare ? 'screen' : 'cam'}`;
    const others = tiles.filter(
      (t) => `${t.identity}:${t.isScreenShare ? 'screen' : 'cam'}` !== spotKey
    );

    return (
      <div
        className={`flex h-full gap-3 ${
          layout === 'sidebar' ? 'flex-col lg:flex-row' : 'flex-col'
        }`}
      >
        <div className="flex-1 min-h-0">
          <MeetParticipantTile
            tile={spotlightTile}
            isPinned={pinnedKey === spotKey}
            onTogglePin={onTogglePin}
            allowFullscreen
          />
        </div>
        {others.length > 0 && (
          <div
            className={`flex gap-2 overflow-auto ${
              layout === 'sidebar'
                ? 'lg:flex-col lg:w-48 shrink-0 pb-1'
                : 'pb-1 shrink-0'
            }`}
          >
            {others.map((t) => {
              const k = `${t.identity}:${t.isScreenShare ? 'screen' : 'cam'}`;
              return (
                <div key={k} className="w-40 lg:w-full shrink-0">
                  <MeetParticipantTile
                    tile={t}
                    isPinned={pinnedKey === k}
                    onTogglePin={onTogglePin}
                    compact
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(tiles.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const visible = tiles.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  const gridCols =
    visible.length <= 1
      ? 'grid-cols-1 max-w-4xl mx-auto'
      : visible.length <= 2
        ? 'grid-cols-1 sm:grid-cols-2'
        : visible.length <= 4
          ? 'grid-cols-1 sm:grid-cols-2'
          : 'grid-cols-2 lg:grid-cols-3';

  return (
    <div className="flex flex-col h-full gap-2">
      <div className={`flex-1 grid ${gridCols} gap-3 items-center`}>
        {visible.map((t) => {
          const k = `${t.identity}:${t.isScreenShare ? 'screen' : 'cam'}`;
          return (
            <MeetParticipantTile
              key={k}
              tile={t}
              isPinned={pinnedKey === k}
              onTogglePin={onTogglePin}
            />
          );
        })}
      </div>
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 text-xs text-[var(--color-text-secondary)]">
          <button
            type="button"
            disabled={safePage === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="px-2 py-1 rounded border border-[var(--color-border)] disabled:opacity-40 cursor-pointer"
          >
            Trước
          </button>
          <span>
            Trang {safePage + 1}/{totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages - 1}
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            className="px-2 py-1 rounded border border-[var(--color-border)] disabled:opacity-40 cursor-pointer"
          >
            Sau
          </button>
        </div>
      )}
    </div>
  );
};

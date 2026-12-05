import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SONG_SPEEDS } from '@/hooks/use-song-player';
import type { Song } from '@/utils/songs';

interface SongMenuProps {
  songs: Song[];
  playingId: string | null;
  speed: number;
  onSpeedChange: (speed: number) => void;
  getProgress: () => number;
  onPlay: (song: Song, from?: number) => void;
  onStop: () => void;
  onSeek: (fraction: number) => void;
}

const EqualizerIcon: React.FC = () => (
  <svg className="music-eq" viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true" focusable="false">
    <rect className="music-eq-bar" x="2.2" y="9.5" width="2.4" height="5" rx="1.2" />
    <rect className="music-eq-bar" x="6.5" y="6.5" width="2.4" height="11" rx="1.2" />
    <rect className="music-eq-bar" x="10.8" y="4" width="2.4" height="16" rx="1.2" />
    <rect className="music-eq-bar" x="15.1" y="6.5" width="2.4" height="11" rx="1.2" />
    <rect className="music-eq-bar" x="19.4" y="9.5" width="2.4" height="5" rx="1.2" />
  </svg>
);

const PlayIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true" focusable="false">
    <path d="M8.5 5.6v12.8c0 .8.9 1.3 1.6.9l10-6.4c.6-.4.6-1.4 0-1.8l-10-6.4c-.7-.4-1.6.1-1.6.9Z" />
  </svg>
);

const StopIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true" focusable="false">
    <rect x="6.5" y="6.5" width="11" height="11" rx="2" />
  </svg>
);

const ChevronIcon: React.FC = () => (
  <svg className="music-speed-chevron" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="m7 10 5 5 5-5" />
  </svg>
);

export const SongMenu: React.FC<SongMenuProps> = ({
  songs,
  playingId,
  speed,
  onSpeedChange,
  getProgress,
  onPlay,
  onStop,
  onSeek,
}) => {
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(songs[0]?.id);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLSpanElement | null>(null);
  const pillProgressRef = useRef<HTMLSpanElement | null>(null);
  const ringRef = useRef<SVGCircleElement | null>(null);
  const dragRef = useRef<number | null>(null);
  const seekBarRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const playing = playingId !== null;
  const current = songs.find((song) => song.id === (playingId ?? selectedId)) ?? songs[0];

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      const progress = dragRef.current ?? (playing ? getProgress() : 0);
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${progress})`;
      if (pillProgressRef.current) pillProgressRef.current.style.transform = `scaleX(${progress})`;
      seekBarRef.current?.setAttribute('aria-valuenow', String(Math.round(progress * 100)));
      if (ringRef.current) ringRef.current.style.strokeDashoffset = `${100 - progress * 100}`;
      if (playing) frame = requestAnimationFrame(update);
    };

    update();
    return () => cancelAnimationFrame(frame);
  }, [getProgress, open, playing]);

  const handleTransport = useCallback(() => {
    if (playing) {
      onStop();
      return;
    }

    if (current) onPlay(current);
  }, [current, onPlay, onStop, playing]);

  const fractionAt = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
  };

  const showFraction = (fraction: number) => {
    dragRef.current = fraction;
    if (progressRef.current) progressRef.current.style.transform = `scaleX(${fraction})`;
  };

  const commitSeek = useCallback((fraction: number) => {
    if (playing) onSeek(fraction);
    else if (current) onPlay(current, fraction);
  }, [current, onPlay, onSeek, playing]);

  const handleSeekStart = (event: React.PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
    showFraction(fractionAt(event));
  };

  const handleSeekMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current !== null) showFraction(fractionAt(event));
  };

  const handleSeekEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current === null) return;
    const fraction = fractionAt(event);
    dragRef.current = null;
    setDragging(false);
    commitSeek(fraction);
  };

  const handleSeekCancel = () => {
    dragRef.current = null;
    setDragging(false);
  };

  const handleSeekKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === 'ArrowRight' ? 0.05 : event.key === 'ArrowLeft' ? -0.05 : 0;
    if (!step || !playing) return;
    event.preventDefault();
    onSeek(Math.min(1, Math.max(0, getProgress() + step)));
  };

  const handleSelect = useCallback((song: Song) => {
    setSelectedId(song.id);
    onPlay(song);
  }, [onPlay]);

  if (!current) return null;

  return (
    <div ref={rootRef} className="relative flex h-full min-w-0 max-w-full items-center">
      <button
        type="button"
        aria-label={playing ? `Music, playing ${current.title}` : 'Music'}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`music-button ${playing ? 'music-button-playing' : ''}`}
        onClick={() => setOpen((value) => !value)}
      >
        <EqualizerIcon />
        <span className="music-button-label">{playing ? current.title : 'Songs'}</span>
        {playing && (
          <span className="music-button-track" aria-hidden="true">
            <span ref={pillProgressRef} className="music-button-progress" />
          </span>
        )}
        {playing && (
          <svg className="music-ring" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
            <circle ref={ringRef} cx="50" cy="50" r="48" pathLength={100} />
          </svg>
        )}
      </button>
      {open && (
        <div role="dialog" aria-label="Music" className="music-panel">
          <div className="music-now">
            <button
              type="button"
              aria-label={playing ? `Stop ${current.title}` : `Play ${current.title}`}
              className={`music-transport ${playing ? 'music-transport-playing' : ''}`}
              onClick={handleTransport}
            >
              {playing ? <StopIcon /> : <PlayIcon />}
            </button>
            <div className="music-meta">
              <span className="music-title">{current.title}</span>
              <span className="music-composer">{current.composer}</span>
            </div>
            <label className="music-speed">
              <span className="sr-only">Speed</span>
              <select
                className="music-speed-select"
                value={speed}
                onChange={(event) => onSpeedChange(Number(event.target.value))}
              >
                {SONG_SPEEDS.map((value) => (
                  <option key={value} value={value}>
                    {value}×
                  </option>
                ))}
              </select>
              <ChevronIcon />
            </label>
          </div>
          <div
            ref={seekBarRef}
            role="slider"
            tabIndex={0}
            aria-label="Song position"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={0}
            className={`music-seek ${dragging ? 'music-seek-dragging' : ''}`}
            onPointerDown={handleSeekStart}
            onPointerMove={handleSeekMove}
            onPointerUp={handleSeekEnd}
            onPointerCancel={handleSeekCancel}
            onKeyDown={handleSeekKey}
          >
            <div className="music-track">
              <span ref={progressRef} className="music-progress" />
            </div>
          </div>
          <ul className="music-list" aria-label="Songs">
            {songs.map((song, index) => {
              const isCurrent = song.id === current.id;

              return (
                <li key={song.id}>
                  <button
                    type="button"
                    aria-current={isCurrent ? 'true' : undefined}
                    className={`music-item ${isCurrent ? 'music-item-current' : ''}`}
                    onClick={() => handleSelect(song)}
                  >
                    <span className="music-index">{index + 1}</span>
                    <span className="min-w-0">
                      <span className="music-item-title">{song.title}</span>
                      <span className="music-item-composer">{song.composer}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};

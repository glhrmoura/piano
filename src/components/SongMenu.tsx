import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { Song } from '@/utils/songs';

interface SongMenuProps {
  songs: Song[];
  playingId: string | null;
  onPlay: (song: Song) => void;
  onStop: () => void;
}

const PlayIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true" focusable="false">
    <path d="M8 5.6v12.8c0 .8.9 1.3 1.6.9l10-6.4c.6-.4.6-1.4 0-1.8l-10-6.4C8.9 4.3 8 4.8 8 5.6Z" />
  </svg>
);

const StopIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" aria-hidden="true" focusable="false">
    <rect x="6" y="6" width="12" height="12" rx="2.5" />
  </svg>
);

const CaretIcon: React.FC = () => (
  <svg
    viewBox="0 0 24 24"
    width="1em"
    height="1em"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d="m6 9 6 6 6-6" />
  </svg>
);

export const SongMenu: React.FC<SongMenuProps> = ({ songs, playingId, onPlay, onStop }) => {
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(songs[0]?.id);
  const rootRef = useRef<HTMLDivElement | null>(null);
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

  const handleToggle = useCallback(() => {
    if (playing) {
      onStop();
      return;
    }

    if (current) onPlay(current);
  }, [current, onPlay, onStop, playing]);

  const handleSelect = useCallback((song: Song) => {
    setOpen(false);
    setSelectedId(song.id);
    onPlay(song);
  }, [onPlay]);

  if (!current) return null;

  return (
    <div ref={rootRef} className="relative flex h-full flex-shrink-0 items-center">
      <div className="player-bar">
        <button
          type="button"
          aria-label={playing ? `Stop ${current.title}` : `Play ${current.title}`}
          className={`player-toggle ${playing ? 'player-toggle-playing' : ''}`}
          onClick={handleToggle}
        >
          {playing ? <StopIcon /> : <PlayIcon />}
        </button>
        <button
          type="button"
          aria-label="Choose a song"
          aria-haspopup="menu"
          aria-expanded={open}
          className="player-picker"
          onClick={() => setOpen((value) => !value)}
        >
          <span className="player-title">{current.title}</span>
          <span className="player-caret">
            <CaretIcon />
          </span>
        </button>
      </div>
      {open && (
        <ul role="menu" aria-label="Songs" className="song-menu">
          {songs.map((song) => (
            <li key={song.id} role="none">
              <button
                type="button"
                role="menuitem"
                className={`song-menu-item ${song.id === current.id ? 'song-menu-item-current' : ''}`}
                onClick={() => handleSelect(song)}
              >
                <span className="song-menu-title">{song.title}</span>
                <span className="song-menu-composer">{song.composer}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

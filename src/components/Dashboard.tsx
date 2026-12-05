import React from 'react';
import { Minimap } from '@/components/Minimap';
import { SongMenu } from '@/components/SongMenu';
import type { Song } from '@/utils/songs';

interface ChevronProps {
  direction: 'left' | 'right';
}

const Chevron: React.FC<ChevronProps> = ({ direction }) => (
  <svg
    viewBox="0 0 24 24"
    width="1em"
    height="1em"
    fill="none"
    stroke="currentColor"
    strokeWidth="3.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    style={direction === 'right' ? { transform: 'scaleX(-1)' } : undefined}
  >
    <path d="M15.5 4.5 8 12l7.5 7.5" />
  </svg>
);

interface DashboardProps {
  onPrevious: () => void;
  onNext: () => void;
  keyboardRef: React.RefObject<HTMLDivElement>;
  songs: Song[];
  playingId: string | null;
  speed: number;
  onSpeedChange: (speed: number) => void;
  getProgress: () => number;
  onPlaySong: (song: Song, from?: number) => void;
  onStopSong: () => void;
  onSeekSong: (fraction: number) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  onPrevious,
  onNext,
  keyboardRef,
  songs,
  playingId,
  speed,
  onSpeedChange,
  getProgress,
  onPlaySong,
  onStopSong,
  onSeekSong,
}) => {
  return (
    <div className="dashboard-rail dashboard-grid relative z-10 h-full w-full px-[3vw] py-[1.5vh] box-border">
      <div className="dashboard-nav flex w-full items-stretch justify-center gap-[max(8px,0.9vw)]">
        <button
          type="button"
          aria-label="Previous"
          className="nav-button flex aspect-square h-[72%] self-center flex-shrink-0 cursor-pointer items-center justify-center outline-none text-[max(1.45vw,1.45vh)]"
          onClick={onPrevious}
        >
          <Chevron direction="left" />
        </button>
        <div className="minimap-shell">
          <Minimap keyboardRef={keyboardRef} />
        </div>
        <button
          type="button"
          aria-label="Next"
          className="nav-button flex aspect-square h-[72%] self-center flex-shrink-0 cursor-pointer items-center justify-center outline-none text-[max(1.45vw,1.45vh)]"
          onClick={onNext}
        >
          <Chevron direction="right" />
        </button>
      </div>
      <div className="dashboard-player flex">
        <SongMenu
          songs={songs}
          playingId={playingId}
          speed={speed}
          onSpeedChange={onSpeedChange}
          getProgress={getProgress}
          onPlay={onPlaySong}
          onStop={onStopSong}
          onSeek={onSeekSong}
        />
      </div>
    </div>
  );
};

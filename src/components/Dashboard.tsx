import React from 'react';
import { Minimap } from '@/components/Minimap';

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
}

export const Dashboard: React.FC<DashboardProps> = ({
  onPrevious,
  onNext,
  keyboardRef
}) => {
  return (
    <div className="dashboard-rail relative z-10 flex h-full w-full items-center justify-center px-[3vw] py-[1.5vh] box-border">
      <div className="flex h-[min(7.5vw,7.5vh)] w-full max-w-[1100px] items-stretch justify-center gap-[2.5vw]">
        <button
          type="button"
          aria-label="Previous"
          className="nav-button flex aspect-square h-full flex-shrink-0 cursor-pointer items-center justify-center outline-none text-[max(1.6vw,1.6vh)]"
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
          className="nav-button flex aspect-square h-full flex-shrink-0 cursor-pointer items-center justify-center outline-none text-[max(1.6vw,1.6vh)]"
          onClick={onNext}
        >
          <Chevron direction="right" />
        </button>
      </div>
    </div>
  );
};

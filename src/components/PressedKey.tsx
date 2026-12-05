import React, { memo } from 'react';
import { STAGE_HEIGHT, STAGE_WIDTH } from '@/utils/pianoLayout';
import { PRESSED_KEYS, PRESSED_SPRITE } from '@/utils/pressed-sprite';

interface PressedKeyProps {
  note: string;
  register: (note: string, element: HTMLDivElement | null) => void;
}

const percent = (value: number, total: number) => `${(value / total) * 100}%`;

export const PressedKey: React.FC<PressedKeyProps> = memo(({ note, register }) => {
  const cell = PRESSED_KEYS[note];
  if (!cell) return null;

  const [left, width, height, spriteX, cellWidth, cellHeight] = cell;
  const { width: spriteWidth, height: spriteHeight } = PRESSED_SPRITE;

  return (
    <div
      ref={(element) => register(note, element)}
      aria-hidden="true"
      className="key-pressed"
      style={{
        left: percent(left, STAGE_WIDTH),
        width: percent(width, STAGE_WIDTH),
        height: percent(height, STAGE_HEIGHT),
        backgroundSize: `${(spriteWidth / cellWidth) * 100}% ${(spriteHeight / cellHeight) * 100}%`,
        backgroundPosition: `${(spriteX / (spriteWidth - cellWidth)) * 100}% 0`,
      }}
    />
  );
});

PressedKey.displayName = 'PressedKey';

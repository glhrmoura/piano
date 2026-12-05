import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { KEYBOARD_SEGMENTS, STAGE_WIDTH, type KeyboardSegment } from '@/utils/pianoLayout';

const LOOKAHEAD_VIEWPORTS = 1;
const FALLBACK_DELAY = 15000;
const INTERACTION_EVENTS = ['pointerdown', 'keydown', 'touchstart', 'wheel'] as const;

const isNear = (segment: KeyboardSegment, scroller: HTMLElement, stageWidth: number, margin: number) => {
  const unit = stageWidth / STAGE_WIDTH;
  const start = scroller.scrollLeft - scroller.clientWidth * margin;
  const end = scroller.scrollLeft + scroller.clientWidth * (1 + margin);
  return segment.right * unit > start && segment.left * unit < end;
};

const idle = (callback: () => void) => {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(callback);
    return () => window.cancelIdleCallback(id);
  }

  const id = window.setTimeout(callback, 50);
  return () => window.clearTimeout(id);
};

export const useActiveSegments = (scrollRef: RefObject<HTMLElement>, stageWidth: number) => {
  const [active, setActive] = useState<ReadonlySet<string>>(() => new Set());
  const initialRef = useRef<ReadonlySet<string> | null>(null);

  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller || !stageWidth) return;

    const activate = (ids: string[]) => {
      setActive((current) => {
        const missing = ids.filter((id) => !current.has(id));
        return missing.length ? new Set([...current, ...missing]) : current;
      });
    };

    const nearIds = (margin: number) => KEYBOARD_SEGMENTS
      .filter((segment) => isNear(segment, scroller, stageWidth, margin))
      .map((segment) => segment.id);

    const visible = nearIds(0);
    if (!initialRef.current) initialRef.current = new Set(visible);
    activate(visible);

    const onScroll = () => activate(nearIds(LOOKAHEAD_VIEWPORTS));
    scroller.addEventListener('scroll', onScroll, { passive: true });

    let cancelIdle: (() => void) | null = null;
    let started = false;

    const activateRest = () => {
      if (started) return;
      started = true;
      removeInteractionListeners();

      const queue = KEYBOARD_SEGMENTS.map((segment) => segment.id);
      const next = () => {
        const id = queue.shift();
        if (!id) return;
        activate([id]);
        cancelIdle = idle(next);
      };

      cancelIdle = idle(next);
    };

    const removeInteractionListeners = () => {
      INTERACTION_EVENTS.forEach((type) => window.removeEventListener(type, activateRest, true));
    };

    INTERACTION_EVENTS.forEach((type) => window.addEventListener(type, activateRest, { capture: true, passive: true }));
    const fallback = window.setTimeout(activateRest, FALLBACK_DELAY);

    return () => {
      scroller.removeEventListener('scroll', onScroll);
      removeInteractionListeners();
      window.clearTimeout(fallback);
      cancelIdle?.();
    };
  }, [scrollRef, stageWidth]);

  return { active, initialRef };
};

import { useCallback, useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { Song, SongEvent } from '@/utils/songs';

export interface KeyboardController {
  press: (note: string) => void;
  release: (note: string) => void;
  reveal: (notes: string[]) => void;
}

interface SongAction {
  at: number;
  note: string;
  press: boolean;
}

const START_DELAY = 700;
const TICK_MS = 15;
const END_PAUSE = 400;
const RETRIGGER_GAP = 30;
const MIN_HOLD = 40;

const toActions = (events: SongEvent[]): SongAction[] =>
  events
    .flatMap(({ start, note, duration }) => [
      { at: start, note, press: true },
      { at: start + Math.max(MIN_HOLD, duration - RETRIGGER_GAP), note, press: false },
    ])
    .sort((a, b) => a.at - b.at || Number(a.press) - Number(b.press));

export const useSongPlayer = (controllerRef: RefObject<KeyboardController>) => {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const timerRef = useRef(0);
  const sessionRef = useRef(0);
  const heldRef = useRef(new Map<string, number>());

  const releaseAll = useCallback(() => {
    heldRef.current.forEach((_, note) => controllerRef.current?.release(note));
    heldRef.current.clear();
  }, [controllerRef]);

  const stop = useCallback(() => {
    sessionRef.current += 1;
    window.clearTimeout(timerRef.current);
    releaseAll();
    setPlayingId(null);
  }, [releaseAll]);

  const apply = useCallback(({ note, press }: SongAction) => {
    const controller = controllerRef.current;
    if (!controller) return;

    const count = heldRef.current.get(note) ?? 0;

    if (press) {
      if (count > 0) controller.release(note);
      controller.press(note);
      heldRef.current.set(note, count + 1);
      return;
    }

    if (count <= 1) {
      heldRef.current.delete(note);
      if (count === 1) controller.release(note);
      return;
    }

    heldRef.current.set(note, count - 1);
  }, [controllerRef]);

  const play = useCallback(async (song: Song) => {
    stop();
    const session = sessionRef.current;
    setPlayingId(song.id);

    const events = await song.load().catch(() => null);
    if (session !== sessionRef.current) return;
    if (!events) {
      setPlayingId(null);
      return;
    }

    controllerRef.current?.reveal(events.map((event) => event.note));

    const actions = toActions(events);
    const startedAt = performance.now() + START_DELAY;
    let index = 0;

    const tick = () => {
      if (session !== sessionRef.current) return;

      const elapsed = performance.now() - startedAt;
      while (index < actions.length && actions[index].at <= elapsed) {
        apply(actions[index]);
        index += 1;
      }

      if (index < actions.length) {
        timerRef.current = window.setTimeout(tick, TICK_MS);
        return;
      }

      timerRef.current = window.setTimeout(() => {
        if (session !== sessionRef.current) return;
        releaseAll();
        setPlayingId(null);
      }, END_PAUSE);
    };

    tick();
  }, [apply, controllerRef, releaseAll, stop]);

  useEffect(() => () => {
    sessionRef.current += 1;
    window.clearTimeout(timerRef.current);
  }, []);

  return { playingId, play, stop };
};

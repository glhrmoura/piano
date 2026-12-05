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

export const SONG_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5] as const;

const toActions = (events: SongEvent[]): SongAction[] =>
  events
    .flatMap(({ start, note, duration }) => [
      { at: start, note, press: true },
      { at: start + Math.max(MIN_HOLD, duration - RETRIGGER_GAP), note, press: false },
    ])
    .sort((a, b) => a.at - b.at || Number(a.press) - Number(b.press));

export const useSongPlayer = (
  controllerRef: RefObject<KeyboardController>,
  loadNotes: (notes: string[]) => Promise<void>,
) => {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [speed, setSpeedState] = useState(1);
  const speedRef = useRef(1);
  const progressRef = useRef({ position: 0, total: 0 });
  const timerRef = useRef(0);
  const sessionRef = useRef(0);
  const heldRef = useRef(new Map<string, number>());
  const seekRef = useRef<((fraction: number) => void) | null>(null);

  const releaseAll = useCallback(() => {
    heldRef.current.forEach((_, note) => controllerRef.current?.release(note));
    heldRef.current.clear();
  }, [controllerRef]);

  const stop = useCallback(() => {
    sessionRef.current += 1;
    window.clearTimeout(timerRef.current);
    releaseAll();
    seekRef.current = null;
    progressRef.current = { position: 0, total: 0 };
    setPlayingId(null);
  }, [releaseAll]);

  const setSpeed = useCallback((value: number) => {
    speedRef.current = value;
    setSpeedState(value);
  }, []);

  const getProgress = useCallback(() => {
    const { position, total } = progressRef.current;
    return total > 0 ? Math.min(1, Math.max(0, position / total)) : 0;
  }, []);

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

  const play = useCallback(async (song: Song, from = 0) => {
    stop();
    const session = sessionRef.current;
    setPlayingId(song.id);

    const events = await song.load().catch(() => null);
    if (session !== sessionRef.current) return;
    if (!events) {
      setPlayingId(null);
      return;
    }

    const notes = events.map((event) => event.note);
    await loadNotes(notes);
    if (session !== sessionRef.current) return;

    controllerRef.current?.reveal(notes);

    const actions = toActions(events);
    const total = actions[actions.length - 1]?.at ?? 0;
    let position = -START_DELAY;
    let last = performance.now();
    let index = 0;
    progressRef.current = { position: 0, total };

    const seekTo = (fraction: number) => {
      releaseAll();
      position = Math.min(1, Math.max(0, fraction)) * total;
      last = performance.now();
      index = actions.findIndex((action) => action.at >= position);
      if (index < 0) index = actions.length;
      progressRef.current = { position, total };
    };

    seekRef.current = seekTo;
    if (from > 0) seekTo(from);

    const tick = () => {
      if (session !== sessionRef.current) return;

      const now = performance.now();
      position += position < 0 ? now - last : (now - last) * speedRef.current;
      last = now;
      progressRef.current = { position: Math.max(0, position), total };

      while (index < actions.length && actions[index].at <= position) {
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
        seekRef.current = null;
        progressRef.current = { position: 0, total: 0 };
        setPlayingId(null);
      }, END_PAUSE);
    };

    tick();
  }, [apply, controllerRef, loadNotes, releaseAll, stop]);

  const seek = useCallback((fraction: number) => {
    seekRef.current?.(fraction);
  }, []);

  useEffect(() => () => {
    sessionRef.current += 1;
    window.clearTimeout(timerRef.current);
  }, []);

  return { playingId, speed, setSpeed, getProgress, play, stop, seek };
};

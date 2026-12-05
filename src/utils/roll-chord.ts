import type { SongEvent } from '@/utils/songs';

export interface ChordRoll {
  at: number;
  step: number;
}

const CHORD_WINDOW_MS = 10;

const PITCH_CLASSES: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

const pitchOf = (note: string) => {
  const match = /^([A-G])(\d)(s?)$/.exec(note);
  if (!match) return 0;
  const [, letter, octave, sharp] = match;
  return (Number(octave) + 1) * 12 + PITCH_CLASSES[letter] + (sharp ? 1 : 0);
};

const rollOne = (events: SongEvent[], { at, step }: ChordRoll): SongEvent[] => {
  const chord = events
    .filter((event) => Math.abs(event.start - at) <= CHORD_WINDOW_MS)
    .sort((a, b) => pitchOf(a.note) - pitchOf(b.note));
  const offsets = new Map(chord.map((event, index) => [event, index * step]));

  return events.map((event) => {
    const offset = offsets.get(event);
    return offset ? { ...event, start: event.start + offset, duration: Math.max(step, event.duration - offset) } : event;
  });
};

export const rollChordsAt = (events: SongEvent[], rolls: ChordRoll[]): SongEvent[] =>
  rolls.reduce(rollOne, events);

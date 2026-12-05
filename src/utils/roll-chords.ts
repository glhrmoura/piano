import type { SongEvent } from '@/utils/songs';

const CHORD_WINDOW_MS = 10;
const ROLL_STEP_MS = 14;
const MAX_ROLL_MS = 70;
const MIN_DURATION_MS = 60;
const MIN_ROLL_NOTES = 3;
const HAND_REACH = 12;
const HAND_SPLIT = 60;
const HELD_CHORD_MS = 700;
const STRETCHED_CHORD_MS = 350;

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

const spanOf = (pitches: number[]) => (pitches.length > 1 ? pitches[pitches.length - 1] - pitches[0] : 0);

const shouldRoll = (ordered: SongEvent[]) => {
  if (ordered.length < MIN_ROLL_NOTES) return false;

  const pitches = ordered.map((event) => pitchOf(event.note));
  const left = pitches.filter((pitch) => pitch < HAND_SPLIT);
  const right = pitches.filter((pitch) => pitch >= HAND_SPLIT);
  const stretched = spanOf(left) > HAND_REACH || spanOf(right) > HAND_REACH;
  const shortest = Math.min(...ordered.map((event) => event.duration));

  return shortest >= HELD_CHORD_MS || (stretched && shortest >= STRETCHED_CHORD_MS);
};

const rollChord = (chord: SongEvent[]): SongEvent[] => {
  if (chord.length < 2) return chord;

  const ordered = [...chord].sort((a, b) => pitchOf(a.note) - pitchOf(b.note));
  if (!shouldRoll(ordered)) return chord;

  const step = Math.min(ROLL_STEP_MS, MAX_ROLL_MS / (ordered.length - 1));

  return ordered.map((event, index) => {
    const offset = Math.min(index * step, Math.max(0, event.duration - MIN_DURATION_MS));
    return { ...event, start: event.start + offset, duration: event.duration - offset };
  });
};

export const rollChords = (events: SongEvent[]): SongEvent[] => {
  const sorted = [...events].sort((a, b) => a.start - b.start);
  const rolled: SongEvent[] = [];
  let chord: SongEvent[] = [];

  sorted.forEach((event) => {
    if (chord.length > 0 && event.start - chord[0].start > CHORD_WINDOW_MS) {
      rolled.push(...rollChord(chord));
      chord = [];
    }
    chord.push(event);
  });

  rolled.push(...rollChord(chord));
  return rolled;
};

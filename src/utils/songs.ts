import { rollChordsAt, type ChordRoll } from '@/utils/roll-chord';

export interface SongEvent {
  start: number;
  note: string;
  duration: number;
}

export interface Song {
  id: string;
  title: string;
  composer: string;
  load: () => Promise<SongEvent[]>;
}

interface SongStep {
  notes: string[];
  length: number;
}

const NOTE_NAMES = ['C', 'Cs', 'D', 'Ds', 'E', 'F', 'Fs', 'G', 'Gs', 'A', 'As', 'B'];
const HOLD_RATIO = 0.85;

const ODE_TO_JOY_PHRASE = `
  F4s+D3*2 F4s*2 G4*2 A4*2 | A4+A2*2 G4*2 F4s*2 E4*2 | D4+D3*2 D4*2 E4*2 F4s*2
`;

const TWINKLE_OPENING = `
  C4+C3*2 C4*2 G4+E3*2 G4*2 | A4+F3*2 A4*2 G4+E3*4 |
  F4+D3*2 F4*2 E4+C3*2 E4*2 | D4+G2*2 D4*2 C4+C3*4 |
`;

const TWINKLE_MIDDLE = `
  G4+E3*2 G4*2 F4+D3*2 F4*2 | E4+C3*2 E4*2 D4+G2*4 |
`;

const MINUET_OPENING = `
  D5+G3*2 G4 A4 B4 C5 | D5+B3*2 G4*2 G4*2 | E5+C4*2 C5 D5 E5 F5s | G5+B3*2 G4*2 G4*2 |
  C5+A3*2 D5 C5 B4 A4 | B4+G3*2 C5 B4 A4 G4 |
`;

const parseSong = (score: string): SongStep[] =>
  score
    .split(/\s+/)
    .filter((token) => token && token !== '|')
    .map((token) => {
      const [notes, length] = token.split('*');
      return {
        notes: notes === '-' ? [] : notes.split('+'),
        length: length ? Number(length) : 1,
      };
    });

const fromScore = (score: string, unitMs: number): SongEvent[] => {
  let time = 0;

  return parseSong(score).flatMap(({ notes, length }) => {
    const start = time;
    const duration = length * unitMs;
    time += duration;
    return notes.map((note) => ({ start, note, duration: duration * HOLD_RATIO }));
  });
};

const midiToNote = (midi: number) => {
  const name = NOTE_NAMES[midi % 12];
  const octave = Math.floor(midi / 12) - 1;
  return name.endsWith('s') ? `${name[0]}${octave}s` : `${name}${octave}`;
};

const fromMidiEvents = (flat: number[]): SongEvent[] => {
  const events: SongEvent[] = [];

  for (let index = 0; index < flat.length; index += 3) {
    events.push({ start: flat[index], note: midiToNote(flat[index + 1]), duration: flat[index + 2] });
  }

  return events;
};

const scoreSong = (id: string, title: string, composer: string, unitMs: number, score: string): Song => ({
  id,
  title,
  composer,
  load: () => Promise.resolve(fromScore(score, unitMs)),
});

const midiSong = (
  id: string,
  title: string,
  composer: string,
  source: () => Promise<{ default: number[] }>,
  rolls: ChordRoll[] = [],
): Song => ({
  id,
  title,
  composer,
  load: () => source().then((module) => rollChordsAt(fromMidiEvents(module.default), rolls)),
});

export const SONGS: Song[] = [
  midiSong('fur-elise', 'Für Elise', 'Beethoven', () => import('@/songs/fur-elise.json')),
  midiSong('clair-de-lune', 'Clair de Lune', 'Debussy', () => import('@/songs/clair-de-lune.json'), [
    { at: 108000, step: 110 },
    { at: 111000, step: 110 },
    { at: 112500, step: 110 },
    { at: 115500, step: 110 },
  ]),
  midiSong('gymnopedie-1', 'Gymnopédie No. 1', 'Satie', () => import('@/songs/gymnopedie-1.json')),
  midiSong('rondo-alla-turca', 'Rondo alla Turca', 'Mozart', () => import('@/songs/rondo-alla-turca.json')),
  midiSong('the-entertainer', 'The Entertainer', 'Joplin', () => import('@/songs/the-entertainer.json')),
  midiSong('minute-waltz', 'Minute Waltz', 'Chopin', () => import('@/songs/minute-waltz.json')),
  midiSong('prelude-in-c', 'Prelude in C Major', 'Bach', () => import('@/songs/prelude-in-c.json')),
  midiSong('maple-leaf-rag', 'Maple Leaf Rag', 'Joplin', () => import('@/songs/maple-leaf-rag.json')),
  midiSong('traumerei', 'Träumerei', 'Schumann', () => import('@/songs/traumerei.json')),
  midiSong('prelude-e-minor', 'Prelude in E Minor', 'Chopin', () => import('@/songs/prelude-e-minor.json')),
  midiSong('arabesque-1', 'Arabesque No. 1', 'Debussy', () => import('@/songs/arabesque-1.json')),
  scoreSong('ode-to-joy', 'Ode to Joy', 'Beethoven', 260, `
      ${ODE_TO_JOY_PHRASE} F4s+A2*3 E4 E4*4 |
      ${ODE_TO_JOY_PHRASE} E4+A2*3 D4 D4+D3*4 |
      E4+A2*2 E4*2 F4s*2 D4*2 | E4+A2*2 F4s G4 F4s*2 D4*2 |
      E4+A2*2 F4s G4 F4s*2 E4*2 | D4+D3*2 E4*2 A3+A2*4 |
      ${ODE_TO_JOY_PHRASE} E4+A2*3 D4 D4+D3*4
    `),
  scoreSong('twinkle', 'Twinkle, Twinkle, Little Star', 'Traditional', 260, `${TWINKLE_OPENING} ${TWINKLE_MIDDLE} ${TWINKLE_MIDDLE} ${TWINKLE_OPENING}`),
  scoreSong('minuet-in-g', 'Minuet in G', 'Petzold', 210, `
      ${MINUET_OPENING} F4s+D4*2 G4 A4 B4 G4 | A4+D3*6 |
      ${MINUET_OPENING} A4+D4*2 B4 A4 G4 F4s | G4+G3*6
    `),
];


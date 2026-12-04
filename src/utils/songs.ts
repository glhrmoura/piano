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

const FUR_ELISE_THEME = `
  E5 D5s | E5 D5s E5 B4 D5 C5 | A4+A2 E3 A3 C4 E4 A4 | B4+E2 E3 G3s E4 G4s B4 |
  C5+A2 E3 A3 E4 E5 D5s | E5 D5s E5 B4 D5 C5 | A4+A2 E3 A3 C4 E4 A4 |
  B4+E2 E3 G3s E4 C5 B4 |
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

export const SONGS: Song[] = [
  scoreSong('fur-elise', 'Für Elise', 'Beethoven', 150, `
      ${FUR_ELISE_THEME} A4+A2*2 E3 A3 B4 C5 D5 |
      E5+C3 G3 C4 G4 F5 E5 | D5+G2 G3 B3 F4 E5 D5 | C5+A2 E3 A3 E4 D5 C5 |
      B4+E2 E3 E4 E4 E5 E4 | E5 E6 D5s E5 D5s E5 |
      ${FUR_ELISE_THEME} A4+A2*6
    `),
  {
    id: 'clair-de-lune',
    title: 'Clair de Lune',
    composer: 'Debussy',
    load: () => import('@/songs/clair-de-lune.json').then((module) => fromMidiEvents(module.default)),
  },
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


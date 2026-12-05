import { useCallback, useRef } from 'react';
import { Howl } from 'howler';
import { unlockAudio } from '@/utils/audio';

type NotesType = Record<string, Howl>;

const ATTACK_FADE_MS = 6;
const RELEASE_FADE_MS = 40;
const DAMPER_FADE_MS = 280;
const LOAD_TIMEOUT_MS = 8000;

const NOTE_NAMES = [
  'A0', 'A0s', 'B0',
  'C1', 'C1s', 'D1', 'D1s', 'E1', 'F1', 'F1s', 'G1', 'G1s', 'A1', 'A1s', 'B1',
  'C2', 'C2s', 'D2', 'D2s', 'E2', 'F2', 'F2s', 'G2', 'G2s', 'A2', 'A2s', 'B2',
  'C3', 'C3s', 'D3', 'D3s', 'E3', 'F3', 'F3s', 'G3', 'G3s', 'A3', 'A3s', 'B3',
  'C4', 'C4s', 'D4', 'D4s', 'E4', 'F4', 'F4s', 'G4', 'G4s', 'A4', 'A4s', 'B4',
  'C5', 'C5s', 'D5', 'D5s', 'E5', 'F5', 'F5s', 'G5', 'G5s', 'A5', 'A5s', 'B5',
  'C6', 'C6s', 'D6', 'D6s', 'E6', 'F6', 'F6s', 'G6', 'G6s', 'A6', 'A6s', 'B6',
  'C7', 'C7s', 'D7', 'D7s', 'E7', 'F7', 'F7s', 'G7', 'G7s', 'A7', 'A7s', 'B7',
  'C8',
] as const;

const createNote = (note: string): Howl => {
  return new Howl({
    src: [`/audio/${note}.mp3`],
    preload: true,
    format: ['mp3'],
  });
};

export const useNotes = () => {
  const notesRef = useRef<NotesType>({});
  const warmedRef = useRef(false);
  const lastIdsRef = useRef<Record<string, number>>({});

  const getNote = useCallback((note: string): Howl | undefined => {
    if (!NOTE_NAMES.includes(note as typeof NOTE_NAMES[number])) {
      return undefined;
    }

    if (!notesRef.current[note]) {
      notesRef.current[note] = createNote(note);
    }

    return notesRef.current[note];
  }, []);

  const preloadAll = useCallback(() => {
    if (warmedRef.current) return;
    warmedRef.current = true;

    unlockAudio();

    NOTE_NAMES.forEach((note, index) => {
      window.setTimeout(() => {
        const sound = getNote(note);
        if (sound && sound.state() === 'unloaded') {
          sound.load();
        }
      }, Math.floor(index / 10) * 40);
    });
  }, [getNote]);

  const playNote = useCallback((note: string) => {
    unlockAudio();
    preloadAll();

    const sound = getNote(note);
    if (!sound) return;
    unlockAudio();

    const playNow = () => {
      const previousId = lastIdsRef.current[note];

      if (previousId !== undefined && sound.playing(previousId)) {
        sound.fade(sound.volume(previousId) as number, 0, RELEASE_FADE_MS, previousId);
        window.setTimeout(() => sound.stop(previousId), RELEASE_FADE_MS + 10);
      }

      const id = sound.play();
      sound.volume(0, id);
      sound.fade(0, 1, ATTACK_FADE_MS, id);
      lastIdsRef.current[note] = id;
    };

    if (sound.state() === 'loaded') {
      playNow();
      return;
    }

    sound.once('load', () => {
      unlockAudio();
      playNow();
    });

    if (sound.state() === 'unloaded') {
      sound.load();
    }
  }, [getNote, preloadAll]);

  const stopNote = useCallback((note: string) => {
    const sound = notesRef.current[note];
    const id = lastIdsRef.current[note];
    if (!sound || id === undefined || !sound.playing(id)) return;

    delete lastIdsRef.current[note];
    sound.fade(sound.volume(id) as number, 0, DAMPER_FADE_MS, id);
    window.setTimeout(() => sound.stop(id), DAMPER_FADE_MS + 20);
  }, []);

  const loadNotes = useCallback((notes: string[]) => {
    unlockAudio();
    preloadAll();

    const pending = [...new Set(notes)]
      .map((note) => getNote(note))
      .filter((sound): sound is Howl => sound !== undefined && sound.state() !== 'loaded');

    const waits = pending.map((sound) => new Promise<void>((resolve) => {
      sound.once('load', () => resolve());
      sound.once('loaderror', () => resolve());
      if (sound.state() === 'unloaded') sound.load();
    }));

    const timeout = new Promise<void>((resolve) => window.setTimeout(resolve, LOAD_TIMEOUT_MS));
    return Promise.race([Promise.all(waits).then(() => undefined), timeout]);
  }, [getNote, preloadAll]);

  return { playNote, stopNote, preloadAll, loadNotes };
};

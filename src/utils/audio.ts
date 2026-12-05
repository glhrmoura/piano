import { Howler } from 'howler';

let unlocked = false;
let limited = false;
let sessionSet = false;

const MASTER_VOLUME = 0.8;

const limitOutput = (ctx: AudioContext): void => {
  if (limited || !Howler.masterGain) return;
  limited = true;

  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -8;
  limiter.knee.value = 6;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.2;

  Howler.masterGain.disconnect();
  Howler.masterGain.connect(limiter);
  limiter.connect(ctx.destination);
  Howler.volume(MASTER_VOLUME);
};

const preferPlaybackSession = (): void => {
  if (sessionSet) return;
  sessionSet = true;

  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) session.type = 'playback';
};

export const unlockAudio = (): void => {
  const ctx = Howler.ctx;

  if (!ctx) {
    return;
  }

  try {
    preferPlaybackSession();
    limitOutput(ctx);

    if (typeof ctx.resume === 'function' && ctx.state !== 'running') {
      void ctx.resume();
    }

    if (!unlocked) {
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
      if (typeof source.stop === 'function') {
        source.stop(0);
      }
      unlocked = true;
    }
  } catch {
    unlocked = false;
  }
};

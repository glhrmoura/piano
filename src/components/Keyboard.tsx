import { useRef, useEffect, useCallback, useState, forwardRef } from 'react';
import type { MutableRefObject, PointerEvent as ReactPointerEvent } from 'react';
import type { KeyboardController } from '@/hooks/use-song-player';
import { PianoKey } from '@/components/PianoKey';
import { PressedKey } from '@/components/PressedKey';
import { SegmentImage } from '@/components/SegmentImage';
import { useActiveSegments } from '@/hooks/use-active-segments';
import { useFirstInteraction } from '@/hooks/use-first-interaction';
import { setNotePressed } from '@/utils/pressed-notes';
import { PRESSED_SPRITE } from '@/utils/pressed-sprite';
import {
  PIANO_KEYS_BY_LAYER,
  PIANO_KEY_BY_NOTE,
  KEYBOARD_SEGMENTS,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  findKeyByCode,
} from '@/utils/pianoLayout';

interface KeyboardProps {
  onPlay: (note: string) => void;
  onStop?: (note: string) => void;
  onReady?: () => void;
  controllerRef?: MutableRefObject<KeyboardController | null>;
}

interface StageSize {
  width: number;
  height: number;
}

const ASPECT_RATIO = STAGE_WIDTH / STAGE_HEIGHT;
const REVEAL_MARGIN = 0.08;

const noteAt = (x: number, y: number) => {
  const element = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-note]');
  return element?.dataset.note ?? null;
};

export const Keyboard = forwardRef<HTMLDivElement, KeyboardProps>(({ onPlay, onStop, onReady, controllerRef }, ref) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const pressedRef = useRef(new Map<string, HTMLDivElement>());
  const [stage, setStage] = useState<StageSize>({ width: 0, height: 0 });
  const [spriteReady, setSpriteReady] = useState(false);
  const { active, initialRef } = useActiveSegments(scrollRef, stage.width);
  const interacted = useFirstInteraction(scrollRef);
  const heldRef = useRef(new Set<string>());
  const loadedImagesRef = useRef(new Set<string>());

  const setRefs = useCallback((node: HTMLDivElement | null) => {
    scrollRef.current = node;

    if (typeof ref === 'function') {
      ref(node);
      return;
    }

    if (ref) {
      (ref as MutableRefObject<HTMLDivElement | null>).current = node;
    }
  }, [ref]);

  useEffect(() => {
    if (!interacted || spriteReady) return;

    let cancelled = false;
    const image = new Image();
    image.src = PRESSED_SPRITE.url;
    image.decode()
      .catch(() => null)
      .then(() => {
        if (!cancelled) setSpriteReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [interacted, spriteReady]);

  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;

    const measure = () => {
      const availableWidth = scroller.clientWidth;
      const availableHeight = scroller.clientHeight;
      let width = availableHeight * ASPECT_RATIO;
      let height = availableHeight;

      if (width < availableWidth) {
        width = availableWidth;
        height = availableWidth / ASPECT_RATIO;
      }

      setStage({ width, height });
    };

    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(scroller);

    return () => {
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;

    let startX = 0;

    const onTouchStart = (event: TouchEvent) => {
      startX = event.touches[0]?.clientX ?? 0;
    };

    const onTouchMove = (event: TouchEvent) => {
      const currentX = event.touches[0]?.clientX ?? 0;
      const deltaX = currentX - startX;
      const maxScrollLeft = scroller.scrollWidth - scroller.clientWidth;
      const atStart = scroller.scrollLeft <= 0;
      const atEnd = scroller.scrollLeft >= maxScrollLeft - 1;

      if ((atStart && deltaX > 0) || (atEnd && deltaX < 0)) {
        event.preventDefault();
      }
    };

    scroller.addEventListener('touchstart', onTouchStart, { passive: true });
    scroller.addEventListener('touchmove', onTouchMove, { passive: false });

    return () => {
      scroller.removeEventListener('touchstart', onTouchStart);
      scroller.removeEventListener('touchmove', onTouchMove);
    };
  }, []);

  const readyRef = useRef(false);
  const onReadyRef = useRef(onReady);

  onReadyRef.current = onReady;

  const registerPressed = useCallback((note: string, element: HTMLDivElement | null) => {
    if (element) {
      pressedRef.current.set(note, element);
      return;
    }

    pressedRef.current.delete(note);
  }, []);

  const setPressed = useCallback((note: string, pressed: boolean) => {
    setNotePressed(note, pressed);
    pressedRef.current.get(note)?.classList.toggle('key-pressed-on', pressed);
  }, []);

  const handleImageLoad = useCallback((id: string) => {
    loadedImagesRef.current.add(id);

    const initial = initialRef.current;
    const initialLoaded = initial !== null && [...initial].every((segmentId) => loadedImagesRef.current.has(segmentId));

    if (!readyRef.current && initialLoaded) {
      readyRef.current = true;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => onReadyRef.current?.());
      });
    }
  }, [initialRef]);

  const press = useCallback((note: string) => {
    heldRef.current.add(note);
    setPressed(note, true);
    onPlay(note);
  }, [onPlay, setPressed]);

  const release = useCallback((note: string) => {
    heldRef.current.delete(note);
    setPressed(note, false);
    onStop?.(note);
  }, [onStop, setPressed]);

  const reveal = useCallback((notes: string[]) => {
    const scroller = scrollRef.current;
    const keys = notes.flatMap((note) => PIANO_KEY_BY_NOTE.get(note) ?? []);
    if (!scroller || keys.length === 0) return;

    const unit = scroller.scrollWidth / 100;
    const centers = keys.map((key) => (key.left + key.width / 2) * unit);
    const low = Math.min(...keys.map((key) => key.left)) * unit;
    const high = Math.max(...keys.map((key) => key.left + key.width)) * unit;
    const margin = scroller.clientWidth * REVEAL_MARGIN;
    const start = scroller.scrollLeft + margin;
    const end = scroller.scrollLeft + scroller.clientWidth - margin;
    if (low >= start && high <= end) return;

    const fits = high - low <= scroller.clientWidth - margin * 2;
    const target = fits ? (low + high) / 2 : centers.reduce((sum, center) => sum + center, 0) / centers.length;
    scroller.scrollTo({ left: target - scroller.clientWidth / 2, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (!controllerRef) return;
    controllerRef.current = { press, release, reveal };
    return () => {
      controllerRef.current = null;
    };
  }, [controllerRef, press, release, reveal]);

  const glideRef = useRef<{ pointerId: number; note: string | null } | null>(null);

  const handlePointerDown = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch' || event.button !== 0) return;

    const note = (event.target as HTMLElement).closest<HTMLElement>('[data-note]')?.dataset.note;
    if (!note) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    glideRef.current = { pointerId: event.pointerId, note };
    press(note);
  }, [press]);

  const handlePointerMove = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const glide = glideRef.current;
    if (!glide || glide.pointerId !== event.pointerId) return;

    const note = noteAt(event.clientX, event.clientY);
    if (note === glide.note) return;

    if (glide.note) release(glide.note);
    if (note) press(note);
    glide.note = note;
  }, [press, release]);

  const handlePointerUp = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const glide = glideRef.current;
    if (!glide || glide.pointerId !== event.pointerId) return;

    if (glide.note) release(glide.note);
    glideRef.current = null;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }, [release]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const key = findKeyByCode(event.which);
      if (key) press(key.note);
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      const key = findKeyByCode(event.which);
      if (key) release(key.note);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [press, release]);

  const activeSegments = KEYBOARD_SEGMENTS.filter((segment) => active.has(segment.id));

  return (
    <div
      className="keyboard-bed keyboard-scroll relative z-0 h-full w-full overflow-x-auto overflow-y-hidden scrollbar-hide"
      ref={setRefs}
    >
      <div
        className="relative"
        style={{ width: stage.width, height: stage.height }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {stage.width > 0 && activeSegments.map((segment) => (
          <SegmentImage key={`image-${segment.id}`} segment={segment} onLoad={handleImageLoad} />
        ))}
        <div className={`key-pressed-layer ${spriteReady ? 'key-pressed-ready' : ''}`}>
          {PIANO_KEYS_BY_LAYER.map((pianoKey) => (
            <PressedKey key={pianoKey.note} note={pianoKey.note} register={registerPressed} />
          ))}
        </div>
        {PIANO_KEYS_BY_LAYER.map((pianoKey) => (
          <PianoKey
            key={pianoKey.note}
            pianoKey={pianoKey}
            onPress={press}
            onRelease={release}
          />
        ))}
      </div>
    </div>
  );
});

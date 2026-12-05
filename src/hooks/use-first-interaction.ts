import { useEffect, useState } from 'react';
import type { RefObject } from 'react';

const FALLBACK_DELAY = 15000;
const INTERACTION_EVENTS = ['pointerdown', 'keydown', 'touchstart', 'wheel'] as const;

export const useFirstInteraction = (scrollRef: RefObject<HTMLElement>) => {
  const [interacted, setInteracted] = useState(false);

  useEffect(() => {
    if (interacted) return;

    const scroller = scrollRef.current;
    const activate = () => setInteracted(true);

    INTERACTION_EVENTS.forEach((type) => window.addEventListener(type, activate, { capture: true, passive: true }));
    scroller?.addEventListener('scroll', activate, { passive: true });
    const fallback = window.setTimeout(activate, FALLBACK_DELAY);

    return () => {
      INTERACTION_EVENTS.forEach((type) => window.removeEventListener(type, activate, true));
      scroller?.removeEventListener('scroll', activate);
      window.clearTimeout(fallback);
    };
  }, [interacted, scrollRef]);

  return interacted;
};

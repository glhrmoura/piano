import React, { useEffect, useState } from 'react';

interface LoadingScreenProps {
  ready: boolean;
}

const ELEMENT_ID = 'loading-screen';
const HIDDEN_CLASS = 'loading-screen-hidden';
const MIN_DURATION = 2000;
const FALLBACK_DELAY = 15000;
const FADE_DURATION = 700;

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ ready }) => {
  const [timedOut, setTimedOut] = useState(false);
  const [minElapsed, setMinElapsed] = useState(false);
  const hidden = (ready && minElapsed) || timedOut;

  useEffect(() => {
    const elapsed = performance.now();
    const minTimer = window.setTimeout(() => setMinElapsed(true), Math.max(0, MIN_DURATION - elapsed));
    const fallbackTimer = window.setTimeout(() => setTimedOut(true), Math.max(0, FALLBACK_DELAY - elapsed));

    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(fallbackTimer);
    };
  }, []);

  useEffect(() => {
    if (!hidden) return;

    const element = document.getElementById(ELEMENT_ID);
    if (!element) return;

    element.classList.add(HIDDEN_CLASS);
    const timer = window.setTimeout(() => element.remove(), FADE_DURATION);
    return () => window.clearTimeout(timer);
  }, [hidden]);

  return null;
};

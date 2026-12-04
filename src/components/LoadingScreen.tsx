import React, { useEffect, useState } from 'react';

interface LoadingScreenProps {
  ready: boolean;
}

const ELEMENT_ID = 'loading-screen';
const HIDDEN_CLASS = 'loading-screen-hidden';
const FALLBACK_DELAY = 15000;
const FADE_DURATION = 350;

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ ready }) => {
  const [timedOut, setTimedOut] = useState(false);
  const hidden = ready || timedOut;

  useEffect(() => {
    const elapsed = performance.now();
    const fallbackTimer = window.setTimeout(() => setTimedOut(true), Math.max(0, FALLBACK_DELAY - elapsed));

    return () => {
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

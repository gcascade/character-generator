import { useEffect, useRef, useState } from 'react';

/** Characters added per tick, and the tick, while a line types itself. */
export const TYPE_STEP = 2;
export const TYPE_TICK_MS = 20;

/** The user asked for less motion: text appears at once. */
export const reducedMotion = () =>
  typeof window !== 'undefined' &&
  !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * How many characters of a text are shown: all of them, or, while `active`,
 * a growing number until the end, then `onDone` (maintainer feedback: the
 * autoplay types each line). Reduced motion shows everything at once.
 */
export const useTypewriter = (
  length: number,
  active: boolean,
  onDone?: () => void,
  /** Characters added per tick (the autoplay speed). */
  step = TYPE_STEP,
) => {
  const [typing] = useState(() => active && !reducedMotion());
  const [shown, setShown] = useState(typing ? 0 : length);
  const done = useRef(onDone);
  const notified = useRef(false);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    if (!typing) return;
    if (shown >= length) {
      if (!notified.current) {
        notified.current = true;
        done.current?.();
      }
      return;
    }
    const timer = setTimeout(
      () => setShown((n) => Math.min(length, n + step)),
      TYPE_TICK_MS,
    );
    return () => clearTimeout(timer);
  }, [typing, shown, length, step]);
  return {
    shown: Math.min(shown, length),
    done: shown >= length,
    /** Shows the whole text at once (a click on the line). */
    skip: () => setShown(length),
  };
};

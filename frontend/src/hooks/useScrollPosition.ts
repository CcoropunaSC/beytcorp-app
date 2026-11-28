'use client';

import { useEffect, useRef } from 'react';

/**
 * Notifica la posición vertical del scroll, agrupando eventos por frame.
 * @param onChange Callback que recibe `window.scrollY`; se llama también al montar.
 */
export function useScrollPosition(onChange: (scrollY: number) => void): void {
  const callbackRef = useRef(onChange);

  useEffect(() => {
    callbackRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    let frame = 0;
    const handleScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => callbackRef.current(window.scrollY));
    };

    callbackRef.current(window.scrollY);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);
}

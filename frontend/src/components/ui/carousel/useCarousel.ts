'use client';

import { useRef, useState, type KeyboardEvent, type TouchEvent } from 'react';

const SWIPE_THRESHOLD_PX = 50;

/**
 * Estado y manejadores de un carrusel circular.
 * @param count Número de diapositivas.
 * @returns Índice activo, navegación y manejadores de teclado y swipe.
 */
export function useCarousel(count: number) {
  const [index, setIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const goTo = (target: number) => setIndex(((target % count) + count) % count);
  const next = () => goTo(index + 1);
  const prev = () => goTo(index - 1);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'ArrowRight') next();
    else if (event.key === 'ArrowLeft') prev();
    else return;
    event.preventDefault();
  };

  const swipeHandlers = {
    onTouchStart: (event: TouchEvent<HTMLElement>) => {
      touchStartX.current = event.touches[0]?.clientX ?? null;
    },
    onTouchEnd: (event: TouchEvent<HTMLElement>) => {
      const start = touchStartX.current;
      const end = event.changedTouches[0]?.clientX;
      touchStartX.current = null;
      if (start === null || end === undefined) return;
      const delta = end - start;
      if (Math.abs(delta) < SWIPE_THRESHOLD_PX) return;
      if (delta < 0) next();
      else prev();
    },
  };

  return { index, goTo, next, prev, onKeyDown, swipeHandlers };
}

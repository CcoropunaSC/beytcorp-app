'use client';

import { useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribe(onStoreChange: () => void): () => void {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onStoreChange);
  return () => media.removeEventListener('change', onStoreChange);
}

function getSnapshot(): boolean {
  return window.matchMedia(QUERY).matches;
}

// En el servidor se asume movimiento reducido para no animar antes de hidratar.
function getServerSnapshot(): boolean {
  return true;
}

/**
 * Punto único para saber si el visitante prefiere menos movimiento.
 * @returns `true` si `prefers-reduced-motion: reduce` está activo.
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

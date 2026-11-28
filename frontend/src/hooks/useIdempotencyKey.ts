'use client';

import { useMemo } from 'react';

/**
 * Clave de idempotencia de un formulario: una nueva por cada respuesta del servidor (`state`),
 * así un doble clic reutiliza la misma clave (la central no duplica) y el siguiente envío, tras
 * una respuesta, lleva otra.
 */
export function useIdempotencyKey(state: unknown): string {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- la clave cambia con cada respuesta
  return useMemo(() => crypto.randomUUID(), [state]);
}

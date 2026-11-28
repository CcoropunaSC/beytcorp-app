import { describe, expect, it } from 'vitest';
import { FLASH_COOKIE, readFlash } from '@/lib/flash-cookie';

const MESSAGE =
  'Suscripción creada. El SaaS recibirá el alta en unos segundos y su equipo creará el acceso del cliente.';

describe('aviso de una acción que redirige', () => {
  it('se lee con tildes y espacios tal como lo escribió Next (una sola codificación)', () => {
    const cookie = `theme=dark; ${FLASH_COOKIE}=${encodeURIComponent(MESSAGE)}; otra=1`;
    expect(readFlash(cookie)).toBe(MESSAGE);
  });

  it('sin aviso o con un valor mal formado no rompe', () => {
    expect(readFlash('theme=dark')).toBeNull();
    expect(readFlash(`${FLASH_COOKIE}=`)).toBeNull();
    expect(readFlash(`${FLASH_COOKIE}=100%`)).toBe('100%');
  });
});

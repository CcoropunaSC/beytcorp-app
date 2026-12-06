import { fitWithin, MAX_UPLOAD_BYTES, prepareImage } from '@/features/admin/content/prepare-image';

describe('fitWithin', () => {
  it('reduce al lado mayor permitido conservando la proporción', () => {
    expect(fitWithin(4800, 2700)).toEqual({ width: 2400, height: 1350 });
    expect(fitWithin(1000, 3000)).toEqual({ width: 800, height: 2400 });
  });

  it('nunca agranda una imagen pequeña', () => {
    expect(fitWithin(1280, 720)).toEqual({ width: 1280, height: 720 });
  });
});

describe('prepareImage', () => {
  it('devuelve sin cambios una imagen dentro del límite', async () => {
    const file = new File([new Uint8Array(1024)], 'captura.png', { type: 'image/png' });
    expect(await prepareImage(file)).toBe(file);
  });

  it('el límite deja margen bajo los 4,5 MB de Vercel', () => {
    expect(MAX_UPLOAD_BYTES).toBeLessThan(4.5 * 1024 * 1024);
  });
});

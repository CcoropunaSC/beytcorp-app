import { coverScreenshots, GENERIC_COVER_SRC } from '@/features/catalog/cover';
import { isServableImage } from '@/features/catalog/to-solution';

describe('coverScreenshots', () => {
  it('sin capturas devuelve la portada genérica con el nombre del SaaS en el texto alternativo', () => {
    expect(coverScreenshots('Ferrexie', [])).toEqual([
      { src: GENERIC_COVER_SRC, alt: 'Ilustración de un panel de Ferrexie' },
    ]);
  });

  it('con capturas las devuelve sin cambios', () => {
    const shots = [{ src: 'https://images.test/a.jpg', alt: 'Ventas' }];
    expect(coverScreenshots('Ferrexie', shots)).toBe(shots);
  });
});

describe('isServableImage', () => {
  it('solo acepta https://; descarta rutas de ejemplo del sitio y http://', () => {
    expect(isServableImage('https://images.beytcorp.com/catalog/a.jpg')).toBe(true);
    expect(isServableImage('/images/saas/beyt-retail/screenshot-01.webp')).toBe(false);
    expect(isServableImage('http://localhost:8001/media/catalog/a.jpg')).toBe(false);
    expect(isServableImage('//otro.com/a.jpg')).toBe(false);
  });
});

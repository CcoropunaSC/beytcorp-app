import { describe, expect, it } from 'vitest';
import {
  altFromFileName,
  move,
  remove,
  toContentBody,
  update,
} from '@/features/admin/content/content-state';
import { homeFor } from '@/features/auth/routes';

describe('editor de contenido', () => {
  const items = [
    { key: 'a', title: 'A' },
    { key: 'b', title: 'B' },
    { key: 'c', title: 'C' },
  ];

  it('mueve, actualiza y quita sin mutar la lista', () => {
    expect(move(items, 0, 1).map((i) => i.key)).toEqual(['b', 'a', 'c']);
    expect(move(items, 0, -1).map((i) => i.key)).toEqual(['a', 'b', 'c']);
    expect(move(items, 2, 1).map((i) => i.key)).toEqual(['a', 'b', 'c']);
    expect(update(items, 'b', { title: 'X' })[1]?.title).toBe('X');
    expect(remove(items, 'a').map((i) => i.key)).toEqual(['b', 'c']);
    expect(items.map((i) => i.key)).toEqual(['a', 'b', 'c']);
  });

  it('arma el cuerpo de la API sin claves internas y con leyenda nula si está vacía', () => {
    const body = toContentBody(
      [{ key: 'h', title: ' Ventas ', description: 'Caja ', icon: 'shopping-cart' }],
      [{ key: 's', image_url: 'https://cdn/x.jpg', alt: ' Panel ', caption: '  ' }],
    );
    expect(body).toEqual({
      highlights: [{ title: 'Ventas', description: 'Caja', icon: 'shopping-cart' }],
      screenshots: [{ image_url: 'https://cdn/x.jpg', alt: 'Panel', caption: null }],
    });
  });

  it('propone el texto alternativo desde el nombre del archivo', () => {
    expect(altFromFileName('panel-de_ventas.png')).toBe('panel de ventas');
    expect(altFromFileName('.png')).toBe('Captura');
  });

  it('solo el owner entra a la consola', () => {
    expect(homeFor('owner')).toBe('/admin');
    expect(homeFor('sales')).toBe('/portal');
    expect(homeFor('customer_admin')).toBe('/portal');
  });
});

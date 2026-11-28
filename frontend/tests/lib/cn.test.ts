import { cn } from '@/lib/cn';

describe('cn', () => {
  it('combina clases condicionales', () => {
    expect(cn('a', false && 'b', undefined, 'c')).toBe('a c');
  });

  it('resuelve conflictos de Tailwind dejando la última clase', () => {
    expect(cn('px-4 py-2', 'px-6')).toBe('py-2 px-6');
  });

  it('acepta objetos y arreglos', () => {
    expect(cn(['a', { b: true, c: false }])).toBe('a b');
  });
});

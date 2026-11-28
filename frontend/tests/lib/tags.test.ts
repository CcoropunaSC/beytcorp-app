import { describe, expect, it } from 'vitest';
import { formatTags, parseTags, tagsIssue } from '@/lib/tags';

describe('tags del SaaS', () => {
  it('separa por coma, recorta y quita vacíos y repetidos', () => {
    expect(parseTags(' Ferreterías, retail ,Retail,, Abarrotes ')).toEqual([
      'Ferreterías',
      'retail',
      'Abarrotes',
    ]);
    expect(parseTags('')).toEqual([]);
    expect(formatTags(['Salud', 'Clínicas'])).toBe('Salud, Clínicas');
  });

  it('valida cantidad y longitud', () => {
    expect(tagsIssue('a, b, c')).toBeNull();
    expect(tagsIssue(Array.from({ length: 9 }, (_, i) => `t${i}`).join(','))).toMatch(/máximo 8/);
    expect(tagsIssue('x'.repeat(31))).toMatch(/30 caracteres/);
  });
});

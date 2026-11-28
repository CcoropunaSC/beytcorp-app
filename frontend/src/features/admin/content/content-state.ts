import type { ProductDetail } from '@/lib/central/types';

/** Estado del editor de contenido (funciones puras: se prueban sin React). */

export type HighlightDraft = { key: string; title: string; description: string; icon: string };
export type ScreenshotDraft = { key: string; image_url: string; alt: string; caption: string };

export const MAX_HIGHLIGHTS = 12;
export const MAX_SCREENSHOTS = 8;

let counter = 0;
export function draftKey(): string {
  counter += 1;
  return `d${counter}`;
}

export function initialDrafts(product: ProductDetail): {
  highlights: HighlightDraft[];
  screenshots: ScreenshotDraft[];
} {
  return {
    highlights: product.highlights.map((h) => ({ key: draftKey(), ...h })),
    screenshots: product.screenshots.map((s) => ({
      key: draftKey(),
      image_url: s.image_url,
      alt: s.alt,
      caption: s.caption ?? '',
    })),
  };
}

/** Mueve el elemento `index` una posición (`delta` = -1 sube, 1 baja); fuera de rango, igual. */
export function move<T>(items: readonly T[], index: number, delta: number): T[] {
  const target = index + delta;
  if (index < 0 || index >= items.length || target < 0 || target >= items.length) return [...items];
  const next = [...items];
  [next[index], next[target]] = [next[target] as T, next[index] as T];
  return next;
}

export function update<T extends { key: string }>(
  items: readonly T[],
  key: string,
  patch: Partial<T>,
): T[] {
  return items.map((item) => (item.key === key ? { ...item, ...patch } : item));
}

export function remove<T extends { key: string }>(items: readonly T[], key: string): T[] {
  return items.filter((item) => item.key !== key);
}

/** Texto alternativo inicial a partir del nombre del archivo ("panel-ventas.png" → "panel ventas"). */
export function altFromFileName(name: string): string {
  const base = name
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  return base.slice(0, 200) || 'Captura';
}

/** Cuerpo de `PUT /admin/products/{id}/content`. */
export function toContentBody(
  highlights: readonly HighlightDraft[],
  screenshots: readonly ScreenshotDraft[],
) {
  return {
    highlights: highlights.map(({ title, description, icon }) => ({
      title: title.trim(),
      description: description.trim(),
      icon,
    })),
    screenshots: screenshots.map(({ image_url, alt, caption }) => ({
      image_url,
      alt: alt.trim(),
      caption: caption.trim() || null,
    })),
  };
}

/** Problemas del contenido antes de guardar, con la posición del elemento ("Módulo 2: …"). */
export function contentIssues(
  highlights: readonly HighlightDraft[],
  screenshots: readonly ScreenshotDraft[],
): string[] {
  const issues: string[] = [];
  highlights.forEach((h, i) => {
    if (!h.title.trim()) issues.push(`Módulo ${i + 1}: escribe el título.`);
    else if (h.title.trim().length > 80)
      issues.push(`Módulo ${i + 1}: el título admite 80 caracteres.`);
    if (!h.description.trim()) issues.push(`Módulo ${i + 1}: escribe la descripción.`);
    else if (h.description.trim().length > 200)
      issues.push(`Módulo ${i + 1}: la descripción admite 200 caracteres.`);
  });
  screenshots.forEach((s, i) => {
    if (!s.alt.trim())
      issues.push(`Captura ${i + 1}: describe la imagen (texto alternativo para accesibilidad).`);
  });
  return issues;
}

/**
 * Tags de un SaaS: en el formulario se escriben separados por coma; la central los recibe y los
 * devuelve como lista (máximo 8, de hasta 30 caracteres, sin repetidos).
 */
export const MAX_TAGS = 8;
export const MAX_TAG_LENGTH = 30;

/** "Ferreterías, retail ,Retail" → ["Ferreterías", "retail"] (sin vacíos ni repetidos). */
export function parseTags(text: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const raw of text.split(',')) {
    const tag = raw.trim();
    const key = tag.toLocaleLowerCase('es');
    if (tag && !seen.has(key)) {
      seen.add(key);
      tags.push(tag);
    }
  }
  return tags;
}

export function formatTags(tags: readonly string[]): string {
  return tags.join(', ');
}

/** Mensaje de error para el campo de tags, o null si es válido. */
export function tagsIssue(text: string): string | null {
  const tags = parseTags(text);
  if (tags.length > MAX_TAGS) return `Usa como máximo ${MAX_TAGS} tags.`;
  const long = tags.find((t) => t.length > MAX_TAG_LENGTH);
  if (long) return `«${long.slice(0, 12)}…» supera ${MAX_TAG_LENGTH} caracteres.`;
  return null;
}

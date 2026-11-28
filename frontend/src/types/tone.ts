/** Tonos de acento disponibles en el sistema de diseño (tokens de `globals.css`). */
export const ACCENT_TONES = ['primary', 'cyan', 'emerald', 'amber', 'violet'] as const;

export type AccentTone = (typeof ACCENT_TONES)[number];

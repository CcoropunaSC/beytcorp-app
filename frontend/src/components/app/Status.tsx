import { cn } from '@/lib/cn';

export type StatusTone = 'ok' | 'info' | 'warn' | 'off' | 'danger';

const TONES: Record<StatusTone, string> = {
  ok: 'border-signal-400/40 bg-signal-500/10 text-signal',
  info: 'border-primary-400/40 bg-primary-500/10 text-brand',
  warn: 'border-accent-amber/40 bg-accent-amber/10 text-accent-amber',
  off: 'border-line bg-surface-2 text-muted',
  danger: 'border-accent-rose/40 bg-accent-rose/10 text-accent-rose',
};

/** Píldora de estado con texto (el color nunca es la única señal). */
export function Status({ tone, children }: { tone: StatusTone; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
        TONES[tone],
      )}
    >
      {children}
    </span>
  );
}

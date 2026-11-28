'use client';

import { m } from 'motion/react';
import type { ReactNode } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export interface RevealProps {
  readonly children: ReactNode;
  /** Retraso en segundos, para escalonar elementos de una lista. */
  readonly delay?: number;
  readonly className?: string;
}

/**
 * Aparición suave (opacidad y desplazamiento) al entrar en el viewport.
 * Con movimiento reducido renderiza el contenido sin animar.
 */
export function Reveal({ children, delay = 0, className }: RevealProps) {
  const reducedMotion = useReducedMotion();
  if (reducedMotion) return <div className={className}>{children}</div>;

  return (
    <m.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -10% 0px' }}
      transition={{ duration: 0.6, delay, ease: 'easeOut' }}
    >
      {children}
    </m.div>
  );
}

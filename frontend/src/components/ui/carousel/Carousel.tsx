'use client';

import { Children, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { CarouselControls } from './CarouselControls';
import { CarouselTrack } from './CarouselTrack';
import { useCarousel } from './useCarousel';

export interface CarouselProps {
  /** Nombre accesible del carrusel. */
  readonly label: string;
  /** Nombre de cada diapositiva, en el mismo orden que `children`. */
  readonly slideLabels: readonly string[];
  /** Una diapositiva por hijo. */
  readonly children: ReactNode;
  readonly className?: string;
}

/**
 * Carrusel accesible sin autoplay (patrón WAI-ARIA): navegación por nombre, flechas,
 * teclado (← →) y swipe. Todas las diapositivas están en el HTML; las inactivas quedan `inert`.
 */
export function Carousel({ label, slideLabels, children, className }: CarouselProps) {
  const slides = Children.toArray(children);
  const { index, goTo, next, prev, onKeyDown, swipeHandlers } = useCarousel(slides.length);

  return (
    <div
      role="region"
      aria-roledescription="carrusel"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cn('flex flex-col gap-8', className)}
    >
      <CarouselControls
        labels={slideLabels}
        index={index}
        onSelect={goTo}
        onPrev={prev}
        onNext={next}
      />
      <CarouselTrack slides={slides} labels={slideLabels} index={index} {...swipeHandlers} />
    </div>
  );
}

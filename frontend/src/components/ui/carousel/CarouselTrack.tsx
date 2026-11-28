import { isValidElement, type ReactNode, type TouchEventHandler } from 'react';

export interface CarouselTrackProps {
  readonly slides: readonly ReactNode[];
  readonly labels: readonly string[];
  readonly index: number;
  readonly onTouchStart: TouchEventHandler<HTMLElement>;
  readonly onTouchEnd: TouchEventHandler<HTMLElement>;
}

/** Pista horizontal: desplaza las diapositivas y deja `inert` las que no están activas. */
export function CarouselTrack({
  slides,
  labels,
  index,
  onTouchStart,
  onTouchEnd,
}: CarouselTrackProps) {
  return (
    <div className="overflow-hidden" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div
        aria-live="polite"
        className="flex transition-transform duration-500 ease-out motion-reduce:transition-none"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {slides.map((slide, i) => (
          <div
            key={isValidElement(slide) && slide.key !== null ? slide.key : labels[i]}
            role="group"
            aria-roledescription="diapositiva"
            aria-label={`${i + 1} de ${slides.length}: ${labels[i] ?? ''}`}
            aria-hidden={i !== index}
            inert={i !== index}
            className="w-full shrink-0"
          >
            {slide}
          </div>
        ))}
      </div>
    </div>
  );
}

import { Container } from '@/components/ui/container/Container';
import { Reveal } from '@/components/ui/reveal/Reveal';
import { SectionHeading } from '@/components/ui/section-heading/SectionHeading';
import { cn } from '@/lib/cn';
import type { ServicesContent } from '@/types/content';
import { FeaturedServiceCard } from './FeaturedServiceCard';
import { ServiceCard } from './ServiceCard';

export interface ServicesSectionProps {
  readonly id: string;
  readonly content: ServicesContent;
}

const TITLE_ID = 'services-title';

/** Ancho de cada pieza en la grilla de 6 columnas: 4 + 2 arriba, 3 + 3 abajo. */
const SPANS = [
  'md:col-span-2 lg:col-span-4',
  'lg:col-span-2',
  'lg:col-span-3',
  'md:col-span-2 lg:col-span-3',
] as const;

/**
 * Mosaico de servicios: el destacado (software a medida) es la pieza grande en tinta y el resto
 * se reparte a su lado y debajo en tarjetas blancas.
 */
export function ServicesSection({ id, content }: ServicesSectionProps) {
  return (
    <section id={id} aria-labelledby={TITLE_ID} className="relative bg-canvas py-24 lg:py-32">
      <Container>
        <SectionHeading
          index={1}
          align="left"
          eyebrow={content.eyebrow}
          title={content.title}
          titleId={TITLE_ID}
          description={content.description}
        />
        <ul className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-6 lg:gap-5">
          {content.items.map((item, index) => (
            <li key={item.id} className={cn(SPANS[index % SPANS.length])}>
              <Reveal delay={(index % 3) * 0.08} className="h-full">
                {item.featured ? (
                  <FeaturedServiceCard item={item} linkLabel={content.linkLabel} />
                ) : (
                  <ServiceCard item={item} linkLabel={content.linkLabel} position={index + 1} />
                )}
              </Reveal>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

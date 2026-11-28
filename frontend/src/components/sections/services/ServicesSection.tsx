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

/**
 * Grilla de servicios: el destacado (software a medida) ocupa todo el ancho y el resto
 * se reparte en tarjetas iguales debajo.
 */
export function ServicesSection({ id, content }: ServicesSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={TITLE_ID}
      className="relative bg-canvas py-20 theme-dark lg:py-28"
    >
      <Container>
        <SectionHeading
          index={1}
          align="left"
          eyebrow={content.eyebrow}
          title={content.title}
          titleId={TITLE_ID}
          description={content.description}
        />
        <ul className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {content.items.map((item, index) => (
            <li key={item.id} className={cn(item.featured && 'md:col-span-2 lg:col-span-3')}>
              <Reveal delay={(index % 3) * 0.08} className="h-full">
                {item.featured ? (
                  <FeaturedServiceCard item={item} linkLabel={content.linkLabel} />
                ) : (
                  <ServiceCard item={item} linkLabel={content.linkLabel} />
                )}
              </Reveal>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

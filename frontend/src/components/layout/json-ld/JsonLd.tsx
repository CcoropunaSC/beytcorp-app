import { serializeJsonLd } from '@/lib/seo';

export interface JsonLdProps {
  readonly data: Record<string, unknown> | readonly Record<string, unknown>[];
}

/** Inserta datos estructurados schema.org en el HTML. */
export function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      // Contenido generado desde `content/` y escapado por `serializeJsonLd`.
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}

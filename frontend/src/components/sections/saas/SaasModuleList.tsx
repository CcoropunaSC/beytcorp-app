import { IconBadge } from '@/components/ui/icon-badge/IconBadge';
import { cn } from '@/lib/cn';
import type { SaasFeature } from '@/types/content';
import type { AccentTone } from '@/types/tone';

export interface SaasModuleListProps {
  readonly title: string;
  readonly modules: readonly SaasFeature[];
  readonly tone: AccentTone;
  /** Columnas en pantalla grande: 2 (columna lateral o tarjeta) o 3 (sección a todo el ancho). */
  readonly columns?: 2 | 3;
}

/** Módulos de una solución: icono teñido con el tono del rubro, título y una línea. */
export function SaasModuleList({ title, modules, tone, columns = 2 }: SaasModuleListProps) {
  return (
    <div>
      <h4 className="font-mono text-xs font-medium tracking-[0.18em] text-muted uppercase">
        {title}
      </h4>
      <ul className={cn('mt-5 grid gap-5 sm:grid-cols-2', columns === 3 && 'lg:grid-cols-3')}>
        {modules.map((module) => (
          <li key={module.title} className="group flex gap-4">
            <IconBadge icon={module.icon} tone={tone} />
            <div>
              <p className="font-semibold text-ink">{module.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-body">{module.description}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

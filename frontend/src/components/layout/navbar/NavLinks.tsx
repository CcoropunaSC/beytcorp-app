import { cn } from '@/lib/cn';
import type { NavItem } from '@/types/navigation';

export interface NavLinksProps {
  readonly items: readonly NavItem[];
  readonly activeId: string | null;
  readonly orientation?: 'horizontal' | 'vertical';
  readonly onNavigate?: () => void;
  readonly className?: string;
}

const activeClass = {
  horizontal: 'bg-surface-3 text-ink',
  vertical: 'bg-surface-2 text-ink',
} as const;

/** Lista de enlaces de ancla; resalta el de la sección activa con `aria-current`. */
export function NavLinks({
  items,
  activeId,
  orientation = 'horizontal',
  onNavigate,
  className,
}: NavLinksProps) {
  const vertical = orientation === 'vertical';

  return (
    <ul className={cn('flex', vertical ? 'flex-col gap-1' : 'items-center gap-0.5', className)}>
      {items.map((item) => {
        const isActive = item.sectionId === activeId;
        return (
          <li key={item.sectionId}>
            <a
              href={item.href}
              onClick={onNavigate}
              aria-current={isActive ? 'location' : undefined}
              className={cn(
                'block rounded-lg font-medium focus-ring transition-colors duration-200',
                vertical ? 'px-4 py-3 font-display text-2xl tracking-tight' : 'px-3 py-1.5 text-sm',
                isActive ? activeClass[orientation] : 'text-body hover:text-ink',
              )}
            >
              {item.label}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

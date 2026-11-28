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
  horizontal: 'bg-ink/[0.06] text-ink',
  vertical: 'bg-surface-1 text-ink',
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
                'block rounded-full font-medium focus-ring transition-colors duration-200',
                vertical
                  ? 'rounded-2xl px-4 py-3 font-display text-3xl font-semibold tracking-[-0.03em]'
                  : 'px-3.5 py-2 text-sm',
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

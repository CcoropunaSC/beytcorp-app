'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';

export function NavLink({
  href,
  children,
  exact = false,
}: {
  href: string;
  children: React.ReactNode;
  /** Activo solo en esa ruta exacta (p. ej. la primera pestaña de una sección). */
  exact?: boolean;
}) {
  const pathname = usePathname();
  const root = exact || href === '/portal' || href === '/admin';
  const active = root ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium whitespace-nowrap focus-ring transition-colors',
        active ? 'bg-ink text-canvas' : 'text-body hover:bg-surface-2 hover:text-ink',
      )}
    >
      {children}
    </Link>
  );
}

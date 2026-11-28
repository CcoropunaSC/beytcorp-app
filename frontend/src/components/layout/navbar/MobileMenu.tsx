'use client';

import { AnimatePresence, m } from 'motion/react';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button/Button';
import { ROUTES } from '@/lib/constants';
import type { LinkItem, NavItem } from '@/types/navigation';
import { NavLinks } from './NavLinks';

export interface MobileMenuProps {
  readonly id: string;
  readonly isOpen: boolean;
  readonly items: readonly NavItem[];
  readonly activeId: string | null;
  readonly cta: LinkItem;
  readonly featured: LinkItem;
  readonly onClose: () => void;
}

/** Con el menú abierto: Escape lo cierra y la página de fondo no se desplaza. */
function useMenuLock(isOpen: boolean, onClose: () => void) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);
}

/** Accesos al final del menú: soluciones SaaS (destacado), portal y cotización. */
function MenuActions({
  cta,
  featured,
  onClose,
}: Pick<MobileMenuProps, 'cta' | 'featured' | 'onClose'>) {
  return (
    <div className="mt-8 flex flex-col gap-3">
      <Button
        as="a"
        href={featured.href}
        size="lg"
        variant="secondary"
        className="w-full border-primary-400/50 bg-primary-500/10 text-brand"
        onClick={onClose}
      >
        {featured.label}
      </Button>
      <Button
        as="a"
        href={ROUTES.portal}
        size="lg"
        variant="ghost"
        className="w-full"
        onClick={onClose}
      >
        Portal de clientes
      </Button>
      <Button as="a" href={cta.href} size="lg" className="w-full" onClick={onClose}>
        {cta.label}
      </Button>
    </div>
  );
}

/** Panel oscuro a pantalla completa para móvil. Se cierra con Escape o al navegar. */
export function MobileMenu({
  id,
  isOpen,
  items,
  activeId,
  cta,
  featured,
  onClose,
}: MobileMenuProps) {
  useMenuLock(isOpen, onClose);

  return (
    <AnimatePresence>
      {isOpen ? (
        <m.div
          id={id}
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="fixed inset-x-0 top-0 bottom-0 z-40 overflow-y-auto border-t border-line bg-canvas px-6 py-8 pt-24 theme-dark lg:hidden"
        >
          <nav aria-label="Menú móvil">
            <NavLinks
              items={items}
              activeId={activeId}
              orientation="vertical"
              onNavigate={onClose}
            />
          </nav>
          <MenuActions cta={cta} featured={featured} onClose={onClose} />
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}

'use client';

import ArrowRightIcon from '@heroicons/react/24/outline/ArrowRightIcon';
import CloudIcon from '@heroicons/react/24/outline/CloudIcon';
import { useCallback } from 'react';
import { Button } from '@/components/ui/button/Button';
import { Container } from '@/components/ui/container/Container';
import { useActiveSection } from '@/hooks/useActiveSection';
import { useScrollPosition } from '@/hooks/useScrollPosition';
import { cn } from '@/lib/cn';
import { ROUTES, SCROLL_THRESHOLD_PX } from '@/lib/constants';
import { useUiStore } from '@/store/ui.store';
import type { BrandLogo as BrandLogoData, LinkItem, NavItem } from '@/types/navigation';
import { BrandLogo } from '../brand-logo/BrandLogo';
import { MenuToggle } from './MenuToggle';
import { MobileMenu } from './MobileMenu';
import { NavLinks } from './NavLinks';

export interface NavbarProps {
  readonly logo: BrandLogoData;
  readonly items: readonly NavItem[];
  readonly cta: LinkItem;
  /** Acceso destacado junto a "Portal de clientes" (soluciones SaaS). */
  readonly featured: LinkItem;
}

const MOBILE_MENU_ID = 'menu-movil';

/** Sincroniza el scroll con `ui.store` y expone el estado que necesita la barra. */
function useNavbarState(items: readonly NavItem[]) {
  const isScrolled = useUiStore((s) => s.isScrolled);
  const isMenuOpen = useUiStore((s) => s.isMobileMenuOpen);
  const setScrolled = useUiStore((s) => s.setScrolled);
  const toggleMenu = useUiStore((s) => s.toggleMobileMenu);
  const closeMenu = useUiStore((s) => s.closeMobileMenu);
  const activeId = useActiveSection(items.map((item) => item.sectionId));

  useScrollPosition(
    useCallback((y: number) => setScrolled(y > SCROLL_THRESHOLD_PX), [setScrolled]),
  );

  return { isSolid: isScrolled || isMenuOpen, isMenuOpen, toggleMenu, closeMenu, activeId };
}

/** Botón destacado (borde y texto de marca con brillo suave) para ir a las soluciones SaaS. */
export function FeaturedLink({ link, className }: { link: LinkItem; className?: string }) {
  return (
    <Button
      as="a"
      href={link.href}
      size="sm"
      variant="secondary"
      className={cn(
        'border-primary-400/50 bg-primary-500/10 text-brand shadow-glow-sm hover:border-primary-300 hover:bg-primary-500/20 hover:text-ink',
        className,
      )}
    >
      <CloudIcon aria-hidden="true" className="size-4" />
      {link.label}
    </Button>
  );
}

/** Acceso al portal, llamado a la acción y botón del menú móvil. */
function NavActions({
  cta,
  featured,
  isMenuOpen,
  onToggle,
}: {
  cta: LinkItem;
  featured: LinkItem;
  isMenuOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <FeaturedLink link={featured} className="hidden md:inline-flex" />
      <Button
        as="a"
        href={ROUTES.portal}
        size="sm"
        variant="ghost"
        className="hidden md:inline-flex"
      >
        Portal de clientes
      </Button>
      <Button as="a" href={cta.href} size="sm" className="hidden sm:inline-flex">
        {cta.label}
        <ArrowRightIcon aria-hidden="true" className="size-4" />
      </Button>
      <MenuToggle isOpen={isMenuOpen} controlsId={MOBILE_MENU_ID} onToggle={onToggle} />
    </div>
  );
}

/** Barra flotante: transparente arriba y cápsula de vidrio oscuro al desplazarse. */
export function Navbar({ logo, items, cta, featured }: NavbarProps) {
  const { isSolid, isMenuOpen, toggleMenu, closeMenu, activeId } = useNavbarState(items);

  // El menú va fuera del header: un ancestro con backdrop-filter rompería su `position: fixed`.
  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 theme-dark sm:px-4">
        <Container
          className={cn(
            'flex h-14 items-center justify-between gap-6 rounded-2xl border pr-2 pl-4 transition duration-300 lg:pr-2 lg:pl-5',
            isSolid
              ? 'border-line bg-carbon-900/75 shadow-elevated backdrop-blur-xl'
              : 'border-transparent',
          )}
        >
          <BrandLogo logo={logo} onClick={closeMenu} />
          <nav aria-label="Principal" className="hidden lg:block">
            <NavLinks items={items} activeId={activeId} />
          </nav>
          <NavActions cta={cta} featured={featured} isMenuOpen={isMenuOpen} onToggle={toggleMenu} />
        </Container>
      </header>
      <MobileMenu
        id={MOBILE_MENU_ID}
        isOpen={isMenuOpen}
        items={items}
        activeId={activeId}
        cta={cta}
        featured={featured}
        onClose={closeMenu}
      />
    </>
  );
}

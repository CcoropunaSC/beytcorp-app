import type { ReactNode } from 'react';
import { BrandLogo } from '@/components/layout/brand-logo/BrandLogo';
import { site } from '@/content/site';
import type { HeroIconComponent } from '@/types/hero-icon';
import { NavLink } from './NavLink';
import { UserMenu } from './UserMenu';
import type { UserMenuData } from './user-menu-model';

export type ShellLink = { href: string; label: string; icon: HeroIconComponent };

function ShellNav({ area, links }: { area: string; links: readonly ShellLink[] }) {
  return (
    <nav
      aria-label={`Navegación de ${area}`}
      className="mx-auto max-w-7xl overflow-x-auto px-4 sm:px-6"
    >
      <ul className="flex gap-1 pb-2">
        {links.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <NavLink href={href}>
              <Icon aria-hidden="true" className="size-4 shrink-0" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function AreaBadge({ area, icon: Icon }: { area: string; icon: HeroIconComponent }) {
  return (
    <span className="hidden items-center gap-1.5 rounded-md border border-line px-2 py-0.5 font-mono text-[0.6875rem] tracking-wider text-muted uppercase sm:inline-flex">
      <Icon aria-hidden="true" className="size-3.5" />
      {area}
    </span>
  );
}

/** Marco de la zona privada (portal y consola): marca, navegación con íconos y menú de cuenta. */
export function AppShell({
  area,
  areaIcon,
  links,
  user,
  headerExtra,
  children,
}: {
  area: string;
  areaIcon: HeroIconComponent;
  links: readonly ShellLink[];
  user: UserMenuData;
  /** Contenido junto al menú de cuenta (p. ej. el contacto de soporte del portal). */
  headerExtra?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-canvas theme-dark text-ink">
      <header className="sticky top-0 z-40 border-b border-line bg-carbon-900/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo logo={site.logoOnDark} />
            <AreaBadge area={area} icon={areaIcon} />
          </div>
          <div className="flex items-center gap-2">
            {headerExtra}
            <UserMenu user={user} />
          </div>
        </div>
        <ShellNav area={area} links={links} />
      </header>
      <main id="contenido" className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}

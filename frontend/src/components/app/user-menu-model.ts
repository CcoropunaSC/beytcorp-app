import BuildingOffice2Icon from '@heroicons/react/24/outline/BuildingOffice2Icon';
import GlobeAltIcon from '@heroicons/react/24/outline/GlobeAltIcon';
import KeyIcon from '@heroicons/react/24/outline/KeyIcon';
import type { HeroIconComponent } from '@/types/hero-icon';

/** Datos del menú de usuario (sin React: se prueban como funciones puras). */

export type AppArea = 'admin' | 'portal';
export type UserMenuLink = { href: string; label: string; icon: HeroIconComponent };

export type UserMenuData = {
  name: string;
  email: string;
  /** Rol u organización que se muestra bajo el nombre. */
  context?: string;
  area: AppArea;
};

const PASSWORD: UserMenuLink = {
  href: '/cuenta/contrasena',
  label: 'Cambiar contraseña',
  icon: KeyIcon,
};
const SITE: UserMenuLink = { href: '/', label: 'Ir al sitio web', icon: GlobeAltIcon };

/** Accesos de la cuenta según el área. */
export function accountLinks(area: AppArea): readonly UserMenuLink[] {
  if (area === 'portal') {
    return [
      { href: '/portal/cuenta', label: 'Mi organización', icon: BuildingOffice2Icon },
      PASSWORD,
      SITE,
    ];
  }
  return [PASSWORD, SITE];
}

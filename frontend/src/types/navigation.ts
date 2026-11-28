import type { HeroIconComponent } from './hero-icon';

export interface NavItem {
  readonly label: string;
  /** Ancla absoluta (`/#servicios`) para que funcione también fuera de la home. */
  readonly href: string;
  /** Id de la sección asociada, usado para resaltar el enlace activo. */
  readonly sectionId: string;
}

export interface LinkItem {
  readonly label: string;
  readonly href: string;
}

export interface SocialLink extends LinkItem {
  readonly icon: HeroIconComponent;
}

export interface BrandLogo {
  /** Isotipo (imagen). */
  readonly src: string;
  readonly alt: string;
  /** Dimensiones reales del archivo, para reservar su espacio sin deformarlo. */
  readonly width: number;
  readonly height: number;
  /** Nombre que se muestra como texto junto al isotipo. */
  readonly wordmark?: string;
}

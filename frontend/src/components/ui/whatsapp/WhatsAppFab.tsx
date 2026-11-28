import { WhatsAppIcon } from './WhatsAppIcon';

export interface WhatsAppFabProps {
  /** Enlace `wa.me` (con o sin mensaje prellenado). */
  readonly href: string;
  readonly label?: string;
}

/** Botón circular fijo en la esquina inferior derecha que abre el WhatsApp oficial. */
export function WhatsAppFab({ href, label = 'Escríbenos por WhatsApp' }: WhatsAppFabProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className="fixed right-4 bottom-4 z-50 inline-flex size-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_10px_30px_-8px_rgb(37_211_102/0.6)] focus-ring transition duration-200 hover:-translate-y-0.5 hover:brightness-105 sm:right-6 sm:bottom-6"
    >
      <WhatsAppIcon aria-hidden="true" className="size-7" />
    </a>
  );
}

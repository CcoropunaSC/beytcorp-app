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
      className="group fixed right-4 bottom-4 z-50 inline-flex size-14 items-center justify-center rounded-full bg-whatsapp text-white shadow-[0_12px_32px_-10px_rgb(37_211_102/0.7)] focus-ring transition duration-300 hover:scale-105 sm:right-6 sm:bottom-6"
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-full bg-whatsapp motion-safe:animate-wa-ping"
      />
      <WhatsAppIcon aria-hidden="true" className="relative size-7" />
    </a>
  );
}

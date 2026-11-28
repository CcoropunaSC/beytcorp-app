import { WhatsAppIcon } from '@/components/ui/whatsapp/WhatsAppIcon';
import { formatPhoneNumber } from '@/features/contact/contact-links';
import { contactConfig, whatsappLink } from '@/lib/contact';

/** Mensaje prellenado de soporte, con el nombre de la empresa si se conoce. */
export function supportMessage(customer?: string | null): string {
  return customer
    ? `Hola, Beytcorp. Escribo de ${customer} y necesito ayuda.`
    : 'Hola, Beytcorp. Soy cliente y necesito ayuda.';
}

/** Contacto de soporte visible en la cabecera del portal: WhatsApp oficial con su número. */
export function SupportContact({ customer }: { customer?: string | null }) {
  const number = formatPhoneNumber(contactConfig.whatsappNumber);
  return (
    <a
      href={whatsappLink(supportMessage(customer))}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Soporte por WhatsApp: ${number}`}
      className="inline-flex items-center gap-2 rounded-lg border border-line px-2.5 py-1.5 text-sm text-body focus-ring transition-colors hover:border-ink/40 hover:text-ink"
    >
      <WhatsAppIcon aria-hidden="true" className="size-4 text-[#25D366]" />
      <span className="hidden flex-col leading-tight md:flex">
        <span className="text-[0.6875rem] text-muted">Soporte</span>
        <span className="font-medium text-ink">{number}</span>
      </span>
    </a>
  );
}

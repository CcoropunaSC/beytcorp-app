import ArrowUpRightIcon from '@heroicons/react/24/outline/ArrowUpRightIcon';
import EnvelopeIcon from '@heroicons/react/24/outline/EnvelopeIcon';
import { Button } from '@/components/ui/button/Button';
import { WhatsAppIcon } from '@/components/ui/whatsapp/WhatsAppIcon';

export interface ContactChannelsProps {
  readonly whatsapp: {
    readonly description: string;
    readonly label: string;
    readonly href: string;
  };
  readonly email: {
    readonly label: string;
    readonly address: string;
    readonly href: string;
  };
}

/** Correo de contacto, debajo de WhatsApp. */
function EmailLink({ email }: Pick<ContactChannelsProps, 'email'>) {
  return (
    <a
      href={email.href}
      className="group flex items-center gap-4 rounded-2xl border border-line p-4 text-body focus-ring transition-colors hover:border-line-strong hover:bg-white/5"
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-ink">
        <EnvelopeIcon aria-hidden="true" className="size-5" />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-sm">{email.label}</span>
        <span className="font-medium break-all text-ink group-hover:underline">
          {email.address}
        </span>
      </span>
    </a>
  );
}

/** WhatsApp (frase y botón grande) y, debajo, el correo; pensado para el panel cobalto. */
export function ContactChannels({ whatsapp, email }: ContactChannelsProps) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col items-start gap-6">
        <p className="font-display text-2xl leading-snug font-medium tracking-[-0.02em] text-ink sm:text-3xl">
          {whatsapp.description}
        </p>
        <Button
          as="a"
          href={whatsapp.href}
          target="_blank"
          rel="noopener noreferrer"
          variant="success"
          size="lg"
          className="h-14 w-full px-7 text-base sm:w-auto"
        >
          <WhatsAppIcon aria-hidden="true" className="size-5" />
          {whatsapp.label}
          <ArrowUpRightIcon
            aria-hidden="true"
            className="size-4 transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5"
          />
        </Button>
      </div>
      <EmailLink email={email} />
    </div>
  );
}

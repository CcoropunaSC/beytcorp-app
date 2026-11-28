import EnvelopeIcon from '@heroicons/react/24/outline/EnvelopeIcon';
import { Button } from '@/components/ui/button/Button';
import { Card } from '@/components/ui/card/Card';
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

/** Tarjeta destacada de WhatsApp: una invitación breve y el botón para abrirlo. */
function WhatsAppChannel({ whatsapp }: Pick<ContactChannelsProps, 'whatsapp'>) {
  return (
    <Card className="flex flex-col gap-5 p-6 sm:p-8">
      <p className="text-lg leading-relaxed text-ink">{whatsapp.description}</p>
      <Button
        as="a"
        href={whatsapp.href}
        target="_blank"
        rel="noopener noreferrer"
        variant="success"
        size="lg"
        className="w-full sm:w-auto sm:self-start"
      >
        <WhatsAppIcon aria-hidden="true" className="size-5" />
        {whatsapp.label}
      </Button>
    </Card>
  );
}

/** Correo de contacto, debajo de WhatsApp. */
function EmailChannel({ email }: Pick<ContactChannelsProps, 'email'>) {
  return (
    <div className="rounded-2xl border border-line p-5">
      <a
        href={email.href}
        className="group flex items-center gap-3 rounded-xl text-body focus-ring transition-colors hover:text-ink"
      >
        <EnvelopeIcon aria-hidden="true" className="size-6 shrink-0 text-brand" />
        <span className="flex flex-col">
          <span className="text-sm">{email.label}</span>
          <span className="font-medium break-all text-ink group-hover:underline">
            {email.address}
          </span>
        </span>
      </a>
    </div>
  );
}

/** WhatsApp (destacado) y, debajo, el correo. */
export function ContactChannels({ whatsapp, email }: ContactChannelsProps) {
  return (
    <div className="flex flex-col gap-4">
      <WhatsAppChannel whatsapp={whatsapp} />
      <EmailChannel email={email} />
    </div>
  );
}

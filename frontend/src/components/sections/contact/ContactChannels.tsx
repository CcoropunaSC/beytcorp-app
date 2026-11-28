import ChatBubbleLeftRightIcon from '@heroicons/react/24/outline/ChatBubbleLeftRightIcon';
import EnvelopeIcon from '@heroicons/react/24/outline/EnvelopeIcon';
import { Button } from '@/components/ui/button/Button';

export interface ContactChannelsProps {
  readonly title: string;
  readonly whatsapp: { readonly label: string; readonly href: string };
  readonly email: { readonly label: string; readonly address: string; readonly href: string };
}

/** Canales alternativos al formulario: WhatsApp y correo directo. */
export function ContactChannels({ title, whatsapp, email }: ContactChannelsProps) {
  return (
    <div className="flex flex-col gap-4">
      <h3 className="font-mono text-xs font-medium tracking-[0.18em] text-muted uppercase">
        {title}
      </h3>
      <Button
        as="a"
        href={whatsapp.href}
        target="_blank"
        rel="noopener noreferrer"
        variant="success"
        size="lg"
        className="justify-start"
      >
        <ChatBubbleLeftRightIcon aria-hidden="true" className="size-6" />
        {whatsapp.label}
      </Button>
      <a
        href={email.href}
        className="group flex items-center gap-3 rounded-xl p-2 text-body focus-ring transition-colors hover:text-ink"
      >
        <EnvelopeIcon aria-hidden="true" className="size-6 text-brand" />
        <span className="flex flex-col">
          <span className="text-sm">{email.label}</span>
          <span className="font-medium text-ink">{email.address}</span>
        </span>
      </a>
    </div>
  );
}

import ChatBubbleLeftRightIcon from '@heroicons/react/24/outline/ChatBubbleLeftRightIcon';
import EnvelopeIcon from '@heroicons/react/24/outline/EnvelopeIcon';
import { cn } from '@/lib/cn';
import { footerLinkClass } from './footer.styles';

export interface FooterContact {
  readonly email: string;
  readonly emailHref: string;
  readonly whatsappLabel: string;
  readonly whatsappHref: string;
}

export interface FooterContactListProps {
  readonly contact: FooterContact;
}

const itemClass = cn(footerLinkClass, 'inline-flex items-center gap-2');

/** Correo y WhatsApp del footer (valores de las variables de entorno). */
export function FooterContactList({ contact }: FooterContactListProps) {
  return (
    <>
      <li>
        <a href={contact.emailHref} className={itemClass}>
          <EnvelopeIcon aria-hidden="true" className="size-5 text-brand" />
          {contact.email}
        </a>
      </li>
      <li>
        <a
          href={contact.whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className={itemClass}
        >
          <ChatBubbleLeftRightIcon aria-hidden="true" className="size-5 text-brand" />
          <span>
            <span className="sr-only">WhatsApp </span>
            {contact.whatsappLabel}
          </span>
        </a>
      </li>
    </>
  );
}

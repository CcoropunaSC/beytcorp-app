import type { SocialLink } from '@/types/navigation';

export interface FooterSocialProps {
  readonly social: readonly SocialLink[];
}

/** Enlaces a redes sociales con iconos de Heroicons. */
export function FooterSocial({ social }: FooterSocialProps) {
  return (
    <ul className="flex gap-3" aria-label="Redes sociales">
      {social.map(({ label, href, icon: Icon }) => (
        <li key={href}>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            className="inline-flex size-10 items-center justify-center rounded-lg border border-line bg-surface-1 text-brand focus-ring transition hover:border-primary-400"
          >
            <Icon aria-hidden="true" className="size-5" />
          </a>
        </li>
      ))}
    </ul>
  );
}

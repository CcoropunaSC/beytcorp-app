import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import type { BrandLogo as BrandLogoData } from '@/types/navigation';

export interface BrandLogoProps {
  readonly logo: BrandLogoData;
  readonly href?: string;
  readonly className?: string;
  readonly onClick?: () => void;
}

/**
 * Isotipo enlazado al inicio, con el nombre como texto si `wordmark` está definido.
 * Las dimensiones reales evitan saltos de layout y deformaciones.
 */
export function BrandLogo({ logo, href = '/', className, onClick }: BrandLogoProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn('inline-flex shrink-0 items-center gap-2.5 rounded-md focus-ring', className)}
    >
      <Image
        src={logo.src}
        // Con nombre visible, la imagen es decorativa: el texto da el nombre al enlace.
        alt={logo.wordmark ? '' : logo.alt}
        width={logo.width}
        height={logo.height}
        className="h-8 w-auto"
      />
      {logo.wordmark ? (
        <span className="font-display text-lg font-semibold tracking-tight text-ink">
          {logo.wordmark}
        </span>
      ) : null}
    </Link>
  );
}

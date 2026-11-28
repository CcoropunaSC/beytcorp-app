import Image from 'next/image';
import { cn } from '@/lib/cn';
import type { SaasScreenshot } from '@/types/content';

export interface DeviceFrameProps extends SaasScreenshot {
  readonly sizes: string;
  readonly className?: string;
}

/** Marco de navegador limpio para mostrar una captura del producto. */
export function DeviceFrame({ src, alt, caption, sizes, className }: DeviceFrameProps) {
  return (
    <figure className={cn('flex flex-col gap-3', className)}>
      <div className="overflow-hidden rounded-xl border border-line bg-canvas-alt shadow-elevated">
        <div
          className="flex items-center gap-1.5 border-b border-line bg-surface-2 px-4 py-2.5"
          aria-hidden="true"
        >
          <span className="size-2.5 rounded-full bg-accent-rose" />
          <span className="size-2.5 rounded-full bg-accent-amber" />
          <span className="size-2.5 rounded-full bg-accent-emerald" />
        </div>
        <Image
          src={src}
          alt={alt}
          width={1600}
          height={1000}
          sizes={sizes}
          unoptimized={src.startsWith('http')}
          className="h-auto w-full"
        />
      </div>
      {caption ? <figcaption className="text-sm text-body">{caption}</figcaption> : null}
    </figure>
  );
}

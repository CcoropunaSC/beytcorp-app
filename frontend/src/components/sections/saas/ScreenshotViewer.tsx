'use client';

import Image from 'next/image';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import type { SaasScreenshot } from '@/types/content';
import { DeviceFrame } from './DeviceFrame';

export interface ScreenshotViewerProps {
  readonly screenshots: readonly SaasScreenshot[];
}

/** Captura principal en marco de navegador y miniaturas para cambiarla. */
export function ScreenshotViewer({ screenshots }: ScreenshotViewerProps) {
  const [active, setActive] = useState(0);
  const current = screenshots[active] ?? screenshots[0];
  if (!current) return null;

  return (
    <div className="flex flex-col gap-4">
      <DeviceFrame
        {...current}
        sizes="(min-width: 1280px) 400px, (min-width: 1024px) 33vw, 100vw"
      />
      {screenshots.length > 1 ? (
        <ThumbnailList screenshots={screenshots} active={active} onSelect={setActive} />
      ) : null}
    </div>
  );
}

interface ThumbnailListProps extends ScreenshotViewerProps {
  readonly active: number;
  readonly onSelect: (index: number) => void;
}

function ThumbnailList({ screenshots, active, onSelect }: ThumbnailListProps) {
  return (
    <ul className="grid grid-cols-3 gap-3" aria-label="Capturas">
      {screenshots.map((shot, i) => (
        <li key={shot.src}>
          <button
            type="button"
            onClick={() => onSelect(i)}
            aria-pressed={i === active}
            aria-label={`Ver captura ${i + 1}${shot.caption ? `: ${shot.caption}` : ''}`}
            className={cn(
              'block w-full overflow-hidden rounded-lg border focus-ring transition duration-300',
              i === active
                ? 'border-primary-500 ring-2 ring-primary-500/25'
                : 'border-line opacity-60 hover:opacity-100',
            )}
          >
            <Image
              src={shot.src}
              alt=""
              width={1600}
              height={1000}
              sizes="200px"
              className="h-auto w-full"
            />
          </button>
        </li>
      ))}
    </ul>
  );
}

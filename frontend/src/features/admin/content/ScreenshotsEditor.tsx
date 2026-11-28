'use client';

import Image from 'next/image';
import { Input } from '@/components/ui/input/Input';
import {
  altFromFileName,
  draftKey,
  MAX_SCREENSHOTS,
  move,
  remove,
  type ScreenshotDraft,
  update,
} from './content-state';
import { ListControls } from './ListControls';
import { ScreenshotUploader } from './ScreenshotUploader';

type Change = (fn: (items: ScreenshotDraft[]) => ScreenshotDraft[]) => void;

function ScreenshotFields({
  item,
  set,
}: {
  item: ScreenshotDraft;
  set: (patch: Partial<ScreenshotDraft>) => void;
}) {
  return (
    <>
      <Input
        id={`s-alt-${item.key}`}
        label="Texto alternativo"
        required
        maxLength={200}
        value={item.alt}
        onChange={(e) => set({ alt: e.target.value })}
      />
      <Input
        id={`s-caption-${item.key}`}
        label="Leyenda"
        optional
        maxLength={100}
        value={item.caption}
        onChange={(e) => set({ caption: e.target.value })}
      />
    </>
  );
}

function ScreenshotRow({
  item,
  index,
  total,
  onChange,
}: {
  item: ScreenshotDraft;
  index: number;
  total: number;
  onChange: Change;
}) {
  const set = (patch: Partial<ScreenshotDraft>) =>
    onChange((items) => update(items, item.key, patch));
  return (
    <li className="grid gap-3 rounded-xl border border-line p-4 sm:grid-cols-[9rem_1fr_1fr_auto] sm:items-end">
      <Image
        src={item.image_url}
        alt=""
        width={288}
        height={180}
        unoptimized
        className="h-auto w-36 rounded-lg border border-line object-cover"
      />
      <ScreenshotFields item={item} set={set} />
      <ListControls
        label={`captura ${index + 1}`}
        index={index}
        total={total}
        onMove={(delta) => onChange((items) => move(items, index, delta))}
        onRemove={() => onChange((items) => remove(items, item.key))}
      />
    </li>
  );
}

/** Capturas del SaaS en la landing: subir, describir, ordenar y quitar. */
export function ScreenshotsEditor({
  productId,
  items,
  onChange,
}: {
  productId: string;
  items: ScreenshotDraft[];
  onChange: Change;
}) {
  const add = (url: string, fileName: string) =>
    onChange((current) => [
      ...current,
      { key: draftKey(), image_url: url, alt: altFromFileName(fileName), caption: '' },
    ]);
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-2 text-base font-semibold text-ink">Capturas</legend>
      <ul className="flex flex-col gap-3">
        {items.map((item, index) => (
          <ScreenshotRow
            key={item.key}
            item={item}
            index={index}
            total={items.length}
            onChange={onChange}
          />
        ))}
      </ul>
      {items.length < MAX_SCREENSHOTS ? (
        <ScreenshotUploader productId={productId} onUploaded={add} />
      ) : null}
    </fieldset>
  );
}

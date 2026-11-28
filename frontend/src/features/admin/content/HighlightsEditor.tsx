'use client';

import { Input } from '@/components/ui/input/Input';
import { Select } from '@/components/ui/input/Select';
import { ICON_NAMES } from '@/features/catalog/icons';
import {
  draftKey,
  type HighlightDraft,
  MAX_HIGHLIGHTS,
  move,
  remove,
  update,
} from './content-state';
import { ListControls } from './ListControls';

const ICON_OPTIONS = ICON_NAMES.map((name) => ({ value: name, label: name }));

function HighlightFields({
  item,
  set,
}: {
  item: HighlightDraft;
  set: (patch: Partial<HighlightDraft>) => void;
}) {
  return (
    <>
      <Input
        id={`h-title-${item.key}`}
        label="Título"
        required
        maxLength={80}
        value={item.title}
        onChange={(e) => set({ title: e.target.value })}
      />
      <Input
        id={`h-desc-${item.key}`}
        label="Descripción"
        required
        maxLength={200}
        value={item.description}
        onChange={(e) => set({ description: e.target.value })}
      />
      <Select
        id={`h-icon-${item.key}`}
        label="Ícono"
        options={ICON_OPTIONS}
        value={item.icon}
        onChange={(e) => set({ icon: e.target.value })}
      />
    </>
  );
}

function HighlightRow({
  item,
  index,
  total,
  onChange,
}: {
  item: HighlightDraft;
  index: number;
  total: number;
  onChange: (fn: (items: HighlightDraft[]) => HighlightDraft[]) => void;
}) {
  const set = (patch: Partial<HighlightDraft>) =>
    onChange((items) => update(items, item.key, patch));
  return (
    <li className="grid gap-3 rounded-xl border border-line p-4 sm:grid-cols-[1fr_2fr_10rem_auto] sm:items-end">
      <HighlightFields item={item} set={set} />
      <ListControls
        label={item.title || `módulo ${index + 1}`}
        index={index}
        total={total}
        onMove={(delta) => onChange((items) => move(items, index, delta))}
        onRemove={() => onChange((items) => remove(items, item.key))}
      />
    </li>
  );
}

/** Módulos destacados del SaaS en la landing (título, descripción e ícono). */
export function HighlightsEditor({
  items,
  onChange,
}: {
  items: HighlightDraft[];
  onChange: (fn: (items: HighlightDraft[]) => HighlightDraft[]) => void;
}) {
  const add = () =>
    onChange((current) => [
      ...current,
      { key: draftKey(), title: '', description: '', icon: ICON_NAMES[0] ?? 'cube' },
    ]);
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-2 text-base font-semibold text-ink">Módulos destacados</legend>
      <ul className="flex flex-col gap-3">
        {items.map((item, index) => (
          <HighlightRow
            key={item.key}
            item={item}
            index={index}
            total={items.length}
            onChange={onChange}
          />
        ))}
      </ul>
      {items.length < MAX_HIGHLIGHTS ? (
        <button
          type="button"
          onClick={add}
          className="self-start rounded-lg border border-dashed border-line-strong px-4 py-2 text-sm text-ink focus-ring"
        >
          Agregar módulo
        </button>
      ) : null}
    </fieldset>
  );
}

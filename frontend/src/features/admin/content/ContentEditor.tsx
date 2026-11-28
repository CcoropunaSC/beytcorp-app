'use client';

import { useActionState, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { SubmitButton } from '@/components/app/FormBits';
import type { FormState } from '@/features/auth/actions';
import type { ProductDetail } from '@/lib/central/types';
import { saveContentAction } from '../catalog-edit-actions';
import { contentIssues, initialDrafts, toContentBody } from './content-state';
import { HighlightsEditor } from './HighlightsEditor';
import { ScreenshotsEditor } from './ScreenshotsEditor';

function useResultToast(state: FormState) {
  useEffect(() => {
    if (state.error) toast.error(state.error);
    if (state.ok) toast.success('Contenido guardado. La web se actualiza en unos segundos.');
  }, [state]);
}

function IssueList({ issues }: { issues: string[] }) {
  if (issues.length === 0) return null;
  return (
    <ul
      role="alert"
      className="list-disc rounded-lg border border-accent-rose/40 bg-accent-rose/10 py-2 pr-3 pl-8 text-sm text-accent-rose"
    >
      {issues.map((issue) => (
        <li key={issue}>{issue}</li>
      ))}
    </ul>
  );
}

/** Contenido público del SaaS: módulos destacados y capturas. Se guarda todo junto. */
export function ContentEditor({ product }: { product: ProductDetail }) {
  const [drafts] = useState(() => initialDrafts(product));
  const [highlights, setHighlights] = useState(drafts.highlights);
  const [screenshots, setScreenshots] = useState(drafts.screenshots);
  const [state, action] = useActionState<FormState, FormData>(saveContentAction, {});
  const [issues, setIssues] = useState<string[]>([]);
  useResultToast(state);
  return (
    <form
      action={action}
      className="flex flex-col gap-8"
      onSubmit={(event) => {
        const found = contentIssues(highlights, screenshots);
        setIssues(found);
        if (found.length > 0) event.preventDefault();
      }}
    >
      <input type="hidden" name="product_id" value={product.id} />
      <input
        type="hidden"
        name="content"
        value={JSON.stringify(toContentBody(highlights, screenshots))}
      />
      <HighlightsEditor items={highlights} onChange={setHighlights} />
      <ScreenshotsEditor productId={product.id} items={screenshots} onChange={setScreenshots} />
      <div className="flex flex-col gap-3">
        <IssueList issues={issues} />
        <SubmitButton className="self-start">Guardar contenido</SubmitButton>
      </div>
    </form>
  );
}

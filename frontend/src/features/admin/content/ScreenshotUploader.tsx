'use client';

import { useRef, useState, useTransition } from 'react';
import { uploadImageAction } from '../catalog-edit-actions';
import { ImageTooLargeError, prepareImage } from './prepare-image';

function useUpload(productId: string, onUploaded: (url: string, fileName: string) => void) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const upload = (file: File) => {
    setError(undefined);
    startTransition(async () => {
      if (input.current) input.current.value = '';
      let prepared: File;
      try {
        prepared = await prepareImage(file);
      } catch (failure) {
        setError(
          failure instanceof ImageTooLargeError
            ? failure.message
            : 'No se pudo leer la imagen. Prueba con otro archivo JPG, PNG o WEBP.',
        );
        return;
      }
      const form = new FormData();
      form.append('product_id', productId);
      form.append('file', prepared);
      const result = await uploadImageAction(form);
      if (result.url) onUploaded(result.url, file.name);
      else setError(result.error ?? 'No se pudo subir la imagen.');
    });
  };
  return { input, error, pending, upload };
}

/** Sube una imagen a la central (se valida y se quitan sus metadatos) y entrega su URL. */
export function ScreenshotUploader({
  productId,
  onUploaded,
}: {
  productId: string;
  onUploaded: (url: string, fileName: string) => void;
}) {
  const { input, error, pending, upload } = useUpload(productId, onUploaded);
  return (
    <div className="flex flex-col gap-2">
      <label className="inline-flex cursor-pointer items-center gap-3 self-start rounded-lg border border-dashed border-line-strong px-4 py-2 text-sm text-ink focus-within:ring-2 focus-within:ring-brand">
        {pending ? 'Subiendo…' : 'Subir captura (JPG, PNG o WEBP; las de más de 4 MB se reducen)'}
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          disabled={pending}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload(file);
          }}
        />
      </label>
      {error ? (
        <p role="alert" className="text-sm text-accent-rose">
          {error}
        </p>
      ) : null}
    </div>
  );
}

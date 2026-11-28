'use client';

import Link from 'next/link';

/** Error en la zona privada: muestra el mensaje de la API (ya en español) y permite reintentar. */
export default function AppError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <main
      id="contenido"
      className="mx-auto flex min-h-[60dvh] max-w-lg flex-col items-center justify-center gap-4 px-4 text-center theme-dark"
    >
      <h1 className="text-2xl font-semibold text-ink">No se pudo completar la operación</h1>
      <p role="alert" className="text-sm text-body">
        {error.message || 'Ocurrió un error inesperado.'}
      </p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-lg bg-primary-gradient px-4 py-2 text-sm text-on-primary focus-ring"
        >
          Reintentar
        </button>
        <Link
          href="/ingresar"
          className="rounded-lg border border-line-strong px-4 py-2 text-sm text-ink focus-ring"
        >
          Ir al ingreso
        </Link>
      </div>
    </main>
  );
}

export interface SkipLinkProps {
  readonly targetId: string;
  readonly label?: string;
}

/** Primer elemento enfocable del `body`: salta la navegación hacia el contenido. */
export function SkipLink({ targetId, label = 'Saltar al contenido' }: SkipLinkProps) {
  return (
    <a
      href={`#${targetId}`}
      className="sr-only rounded-full bg-primary-500 px-5 py-3 text-sm font-medium text-on-primary focus-ring focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-100"
    >
      {label}
    </a>
  );
}

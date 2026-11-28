/** Error de la API de la central (Problem Details, RFC 9457). Mensajes ya en español. */
export type FieldError = { loc: (string | number)[]; msg: string; type: string };

export class CentralError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly detail: string,
    readonly errors: FieldError[] = [],
  ) {
    super(detail);
  }

  /** Errores por campo (`body.email` → "email"), para mostrarlos junto a cada input. */
  fieldErrors(): Record<string, string> {
    const result: Record<string, string> = {};
    for (const error of this.errors) {
      const path = error.loc.filter((part) => part !== 'body').join('.');
      if (path && !result[path]) result[path] = error.msg;
    }
    return result;
  }
}

export async function toCentralError(response: Response): Promise<CentralError> {
  try {
    const body = (await response.json()) as {
      code?: string;
      detail?: string;
      errors?: FieldError[];
    };
    return new CentralError(
      response.status,
      body.code ?? `http_${response.status}`,
      body.detail ?? 'Ocurrió un error inesperado. Intenta nuevamente.',
      body.errors ?? [],
    );
  } catch {
    return new CentralError(response.status, `http_${response.status}`, 'Servicio no disponible.');
  }
}

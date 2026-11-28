/**
 * Abre un enlace externo (`mailto:`) en la pestaña actual.
 * Aislado en su propio módulo para poder sustituirlo en pruebas.
 * @param url Enlace a abrir.
 */
export function openExternalUrl(url: string): void {
  window.location.assign(url);
}

/** Rutas de la zona privada según el rol (funciones puras, se prueban sin Next). */
const STAFF_ROLES = new Set(['owner']);

export function isStaffRole(role: string): boolean {
  return STAFF_ROLES.has(role);
}

export function homeFor(role: string): string {
  return isStaffRole(role) ? '/admin' : '/portal';
}

/** `next` solo si es una ruta interna de la zona que le corresponde al rol (evita redirecciones
 * abiertas a otros dominios). */
export function safeNext(next: string, role: string): string | null {
  if (!next.startsWith('/') || next.startsWith('//')) return null;
  const area = isStaffRole(role) ? '/admin' : '/portal';
  return next === area || next.startsWith(`${area}/`) ? next : null;
}

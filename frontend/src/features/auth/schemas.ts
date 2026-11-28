import { z } from 'zod';
import { email, loginPassword, newPassword } from '@/lib/validation/fields';

/** Esquemas del ingreso y del cambio de contraseña: los usan el formulario y la acción. */

export const loginSchema = z.object({
  email: email('tu correo'),
  password: loginPassword.max(128, 'Usa como máximo 128 caracteres.'),
});

export const passwordSchema = z
  .object({
    current_password: z.string().min(1, 'Ingresa tu contraseña actual.'),
    new_password: newPassword,
    confirm: z.string().min(1, 'Repite la nueva contraseña.'),
  })
  .refine((data) => data.new_password === data.confirm, {
    path: ['confirm'],
    message: 'Las contraseñas no coinciden.',
  })
  .refine((data) => !data.current_password || data.new_password !== data.current_password, {
    path: ['new_password'],
    message: 'La nueva contraseña debe ser distinta de la actual.',
  });

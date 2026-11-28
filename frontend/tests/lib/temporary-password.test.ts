import { describe, expect, it } from 'vitest';
import {
  generateTemporaryPassword,
  TEMPORARY_PASSWORD_LENGTH,
} from '@/lib/auth/temporary-password';
import { passwordResetSchema } from '@/features/admin/schemas/customer';

describe('contraseña temporal generada', () => {
  it('12 caracteres sin ambiguos, con mayúscula, minúscula y dígito', () => {
    for (let i = 0; i < 200; i++) {
      const password = generateTemporaryPassword();
      expect(password).toHaveLength(TEMPORARY_PASSWORD_LENGTH);
      expect(password).toMatch(/^[A-HJ-NP-Za-km-z2-9]+$/);
      expect(password).toMatch(/[A-Z]/);
      expect(password).toMatch(/[a-z]/);
      expect(password).toMatch(/\d/);
      expect(passwordResetSchema.safeParse({ temporary_password: password }).success).toBe(true);
    }
  });

  it('no se repite y rechaza longitudes inseguras', () => {
    const many = new Set(Array.from({ length: 500 }, () => generateTemporaryPassword()));
    expect(many.size).toBe(500);
    expect(() => generateTemporaryPassword(6)).toThrow();
  });
});

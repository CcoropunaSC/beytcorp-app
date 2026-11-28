import { describe, expect, it } from 'vitest';
import {
  customerDefaults,
  customerSchema,
  taxIdCorrectionSchema,
} from '@/features/admin/schemas/customer';
import { planCreateSchema } from '@/features/admin/schemas/catalog';
import { paymentSchema } from '@/features/admin/schemas/payment';
import { tenancySchema } from '@/features/admin/schemas/subscription';
import { passwordSchema } from '@/features/auth/schemas';
import { accountSchema } from '@/features/portal/schemas';
import { dniIssue, phoneIssue, rucCheckDigit, rucIssue } from '@/lib/validation/peru';

function messages(result: {
  success: boolean;
  error?: { issues: { path: PropertyKey[]; message: string }[] };
}) {
  return Object.fromEntries(
    (result.error?.issues ?? []).map((i) => [String(i.path[0]), i.message]),
  );
}

describe('documentos y teléfonos de Perú', () => {
  it('valida el RUC: largo, prefijo y dígito verificador', () => {
    expect(rucIssue('20464643720')).toBeNull();
    expect(rucIssue('20100070970')).toBeNull();
    expect(rucCheckDigit('2046464372')).toBe(0);
    expect(rucIssue('2046464372')).toBe('El RUC tiene 11 dígitos (llevas 10).');
    expect(rucIssue('30464643720')).toBe('El RUC debe empezar con 10, 15, 16, 17 o 20.');
    expect(rucIssue('20464643721')).toMatch(/verificador/);
    expect(rucIssue('2046464372A')).toBe('El RUC solo lleva números.');
  });

  it('valida DNI de 8 dígitos y celular de 9 que empieza con 9', () => {
    expect(dniIssue('12345678')).toBeNull();
    expect(dniIssue('1234567')).toBe('El DNI tiene 8 dígitos (llevas 7).');
    expect(phoneIssue('987654321')).toBeNull();
    expect(phoneIssue('187654321')).toBe('El celular empieza con 9.');
    expect(phoneIssue('98765432')).toBe('El celular tiene 9 dígitos (llevas 8).');
  });
});

describe('esquemas de formularios', () => {
  const customer = {
    ...customerDefaults,
    tax_id: '20464643720',
    legal_name: 'Falcon SAC',
    email: 'admin@falcon.com',
  };

  it('cliente: el documento se valida según su tipo', () => {
    expect(customerSchema.safeParse(customer).success).toBe(true);
    const badRuc = messages(customerSchema.safeParse({ ...customer, tax_id: '20464643721' }));
    expect(badRuc.tax_id).toMatch(/verificador/);
    const dni = customerSchema.safeParse({ ...customer, tax_id_type: 'dni', tax_id: '12345678' });
    expect(dni.success).toBe(true);
    const badDni = messages(customerSchema.safeParse({ ...customer, tax_id_type: 'dni' }));
    expect(badDni.tax_id).toBe('El DNI tiene 8 dígitos (llevas 11).');
  });

  it('cliente: celular opcional y correo con formato', () => {
    const result = messages(
      customerSchema.safeParse({ ...customer, phone: '12345', email: 'falcon.com' }),
    );
    expect(result.phone).toBe('El celular empieza con 9.');
    expect(result.email).toMatch(/nombre@empresa.com/);
  });

  it('pago: medio obligatorio y fecha no futura', () => {
    const result = messages(
      paymentSchema.safeParse({
        payment_method: '',
        payment_paid_on: '2999-01-01',
        payment_reference: '',
        payment_comment: '',
      }),
    );
    expect(result.payment_method).toBe('Elige el medio de pago.');
    expect(result.payment_paid_on).toBe('La fecha no puede ser posterior a hoy.');
  });

  it('suscripción: la prueba no exige pago; la pagada sí', () => {
    const base = {
      payment_method: '',
      payment_paid_on: '',
      payment_reference: '',
      payment_comment: '',
    };
    expect(tenancySchema.safeParse({ ...base, mode: 'trial' }).success).toBe(true);
    expect(messages(tenancySchema.safeParse({ ...base, mode: 'paid' })).payment_method).toBe(
      'Elige el medio de pago.',
    );
  });

  it('plan: al menos un precio con formato', () => {
    const schema = planCreateSchema();
    const base = { code: 'pro', name: 'Pro', rank: '20', trial_days: '0', description: '' };
    const prices = {
      price_monthly: '',
      price_quarterly: '',
      price_semiannual: '',
      price_annual: '',
    };
    expect(messages(schema.safeParse({ ...base, ...prices })).price_monthly).toMatch(
      /al menos un precio/,
    );
    expect(
      messages(schema.safeParse({ ...base, ...prices, price_monthly: '14,9' })).price_monthly,
    ).toMatch(/149.90/);
    expect(
      messages(schema.safeParse({ ...base, ...prices, code: 'Plan Pro', price_monthly: '149' }))
        .code,
    ).toMatch(/minúsculas/);
  });

  it('contraseña: letras y números, distinta de la actual y confirmada', () => {
    const result = messages(
      passwordSchema.safeParse({
        current_password: 'Clave1234',
        new_password: 'solotexto',
        confirm: 'x',
      }),
    );
    expect(result.new_password).toBe('Incluye al menos un número.');
    expect(result.confirm).toBe('Las contraseñas no coinciden.');
    const same = messages(
      passwordSchema.safeParse({
        current_password: 'Clave1234',
        new_password: 'Clave1234',
        confirm: 'Clave1234',
      }),
    );
    expect(same.new_password).toMatch(/distinta/);
  });

  it('cuenta del portal: celular y correo', () => {
    expect(accountSchema.safeParse({ email: 'a@b.pe', phone: '', address: '' }).success).toBe(true);
    expect(
      messages(accountSchema.safeParse({ email: 'a@b.pe', phone: '9876', address: '' })).phone,
    ).toBe('El celular tiene 9 dígitos (llevas 4).');
  });
});

describe('corrección del documento', () => {
  it('exige un documento válido y un motivo', () => {
    const ok = { tax_id_type: 'ruc', tax_id: '20464643720', reason: 'RUC equivocado' };
    expect(taxIdCorrectionSchema.safeParse(ok).success).toBe(true);
    const bad = messages(
      taxIdCorrectionSchema.safeParse({ ...ok, tax_id: '2046464372', reason: 'x' }),
    );
    expect(bad.tax_id).toMatch(/11 dígitos/);
    expect(bad.reason).toMatch(/motivo/);
  });
});

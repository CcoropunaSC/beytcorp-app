import { EMPTY_CONTACT_FORM } from '@/features/contact/contact.schema';
import { getFirstErrorField, validateContactForm } from '@/features/contact/validate-contact';

const valid = {
  name: '  Ana  ',
  email: 'ana@empresa.pe',
  company: '',
  need: 'datos',
  message: 'Quiero ordenar mis reportes mensuales.',
};

describe('validateContactForm', () => {
  it('acepta datos válidos y normaliza espacios', () => {
    const result = validateContactForm(valid);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.name).toBe('Ana');
  });

  it('devuelve un mensaje por cada campo obligatorio vacío', () => {
    const result = validateContactForm(EMPTY_CONTACT_FORM);
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(Object.keys(result.errors).sort()).toEqual(['email', 'message', 'name', 'need']);
    expect(result.errors.company).toBeUndefined();
  });

  it('rechaza un correo inválido', () => {
    const result = validateContactForm({ ...valid, email: 'ana@' });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.errors.email).toMatch(/correo/i);
  });

  it('rechaza un tipo de necesidad desconocido', () => {
    const result = validateContactForm({ ...valid, need: 'hackeo' });
    expect(result.success).toBe(false);
  });

  it('respeta los límites de longitud', () => {
    expect(validateContactForm({ ...valid, message: 'corto' }).success).toBe(false);
    expect(validateContactForm({ ...valid, message: 'a'.repeat(1001) }).success).toBe(false);
    expect(validateContactForm({ ...valid, message: 'a'.repeat(1000) }).success).toBe(true);
  });
});

describe('getFirstErrorField', () => {
  it('sigue el orden visual del formulario', () => {
    expect(getFirstErrorField({ message: 'x', email: 'y' })).toBe('email');
    expect(getFirstErrorField({})).toBeUndefined();
  });
});

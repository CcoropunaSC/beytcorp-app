import { parsePublicEnv } from '@/lib/env';

describe('parsePublicEnv', () => {
  it('usa los valores de ejemplo cuando faltan las variables', () => {
    expect(parsePublicEnv({})).toEqual({
      NEXT_PUBLIC_CONTACT_EMAIL: 'contacto@ejemplo.com',
      NEXT_PUBLIC_WHATSAPP_NUMBER: '51999999999',
    });
  });

  it('acepta valores válidos', () => {
    const env = parsePublicEnv({
      NEXT_PUBLIC_CONTACT_EMAIL: 'hola@beytcorp.com',
      NEXT_PUBLIC_WHATSAPP_NUMBER: '51911222333',
    });
    expect(env.NEXT_PUBLIC_CONTACT_EMAIL).toBe('hola@beytcorp.com');
  });

  it('rechaza un correo inválido', () => {
    expect(() => parsePublicEnv({ NEXT_PUBLIC_CONTACT_EMAIL: 'no-es-correo' })).toThrow(
      /Variables de entorno inválidas/,
    );
  });

  it('rechaza un número con signos o espacios', () => {
    expect(() => parsePublicEnv({ NEXT_PUBLIC_WHATSAPP_NUMBER: '+51 999 999 999' })).toThrow();
  });
});

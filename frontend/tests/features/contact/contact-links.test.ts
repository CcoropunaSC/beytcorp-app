import {
  buildContactMessage,
  buildMailtoLink,
  buildSimpleMailto,
  buildWhatsAppLink,
  formatPhoneNumber,
} from '@/features/contact/contact-links';
import type { ContactFormData } from '@/features/contact/contact.schema';

const data: ContactFormData = {
  name: 'María José',
  email: 'maria@empresa.pe',
  company: 'Acme & Hijos',
  need: 'power-bi',
  message: 'Necesito un tablero?\nCon 100% de "datos" #urgente',
};

describe('buildMailtoLink', () => {
  it('codifica asunto y cuerpo con caracteres especiales', () => {
    const link = buildMailtoLink({ email: 'contacto@ejemplo.com' }, data);
    const url = new URL(link);
    expect(url.protocol).toBe('mailto:');
    expect(url.pathname).toBe('contacto@ejemplo.com');
    expect(link).not.toMatch(/[ \n#"]/);
    expect(link).toContain(encodeURIComponent('Acme & Hijos'));
    expect(link).toContain('%0A');
    expect(link.split('&')).toHaveLength(2);
  });

  it('el cuerpo decodificado conserva el mensaje original', () => {
    const link = buildMailtoLink({ email: 'a@b.com' }, data);
    const body = decodeURIComponent(link.split('&body=')[1] ?? '');
    expect(body).toContain('Empresa: Acme & Hijos');
    expect(body).toContain('Necesidad: Tablero Power BI');
    expect(body.endsWith(data.message)).toBe(true);
  });

  it('omite la empresa cuando está vacía', () => {
    const { body } = buildContactMessage({ ...data, company: '' });
    expect(body).not.toContain('Empresa:');
  });
});

describe('buildWhatsAppLink', () => {
  it('construye wa.me con el mensaje codificado', () => {
    expect(buildWhatsAppLink({ whatsappNumber: '51999999999' }, 'Hola, ¿cómo están?')).toBe(
      `https://wa.me/51999999999?text=${encodeURIComponent('Hola, ¿cómo están?')}`,
    );
  });

  it('elimina signos del número', () => {
    expect(buildWhatsAppLink({ whatsappNumber: '+51 999-999-999' }, 'x')).toMatch(
      /^https:\/\/wa\.me\/51999999999\?/,
    );
  });
});

describe('buildSimpleMailto', () => {
  it('sin asunto devuelve solo la dirección', () => {
    expect(buildSimpleMailto('a@b.com')).toBe('mailto:a@b.com');
  });

  it('codifica el asunto', () => {
    expect(buildSimpleMailto('a@b.com', 'Hola & más')).toBe(
      'mailto:a@b.com?subject=Hola%20%26%20m%C3%A1s',
    );
  });
});

describe('formatPhoneNumber', () => {
  it('formatea un número peruano', () => {
    expect(formatPhoneNumber('51999999999')).toBe('+51 999 999 999');
  });
});

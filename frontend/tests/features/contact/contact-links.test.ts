import {
  buildSimpleMailto,
  buildWhatsAppLink,
  formatPhoneNumber,
} from '@/features/contact/contact-links';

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

  it('sin mensaje devuelve solo el número', () => {
    expect(buildWhatsAppLink({ whatsappNumber: '51999999999' })).toBe('https://wa.me/51999999999');
    expect(buildWhatsAppLink({ whatsappNumber: '51999999999' }, '  ')).toBe(
      'https://wa.me/51999999999',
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

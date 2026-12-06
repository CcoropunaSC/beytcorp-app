import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
const incoming = new Headers();
vi.mock('next/headers', () => ({ headers: async () => incoming }));

const { clientIpHeaders } = await import('@/lib/central/config');

describe('clientIpHeaders', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    for (const name of [...incoming.keys()]) incoming.delete(name);
  });

  it('no envía nada sin BFF_SHARED_SECRET', async () => {
    incoming.set('x-real-ip', '198.51.100.7');
    expect(await clientIpHeaders()).toEqual({});
  });

  it('envía la IP de x-real-ip con el secreto', async () => {
    vi.stubEnv('BFF_SHARED_SECRET', 'secreto');
    incoming.set('x-real-ip', '198.51.100.7');
    incoming.set('x-forwarded-for', '192.0.2.1');
    expect(await clientIpHeaders()).toEqual({
      'X-BFF-Secret': 'secreto',
      'X-Client-IP': '198.51.100.7',
    });
  });

  it('sin x-real-ip usa la primera IP de x-forwarded-for', async () => {
    vi.stubEnv('BFF_SHARED_SECRET', 'secreto');
    incoming.set('x-forwarded-for', '198.51.100.7, 10.0.0.1');
    expect((await clientIpHeaders())['X-Client-IP']).toBe('198.51.100.7');
  });

  it('sin IP conocida (desarrollo local) no envía nada', async () => {
    vi.stubEnv('BFF_SHARED_SECRET', 'secreto');
    expect(await clientIpHeaders()).toEqual({});
  });
});

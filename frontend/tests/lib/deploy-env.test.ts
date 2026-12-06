import { deployEnvProblems, REQUIRED_ON_VERCEL } from '@/lib/deploy-env';

const complete = {
  NEXT_PUBLIC_CONTACT_EMAIL: 'hola@beytcorp.com',
  NEXT_PUBLIC_WHATSAPP_NUMBER: '51911222333',
  CENTRAL_API_URL: 'https://api.beytcorp.com',
  CENTRAL_IMAGES_URL: 'https://images.beytcorp.com',
  BFF_SHARED_SECRET: 'x'.repeat(40),
};

describe('deployEnvProblems', () => {
  it('no reporta nada con la configuración completa', () => {
    expect(deployEnvProblems(complete)).toEqual([]);
  });

  it('reporta cada variable obligatoria que falta o está vacía', () => {
    const problems = deployEnvProblems({ CENTRAL_API_URL: '  ' });
    expect(problems).toHaveLength(REQUIRED_ON_VERCEL.length);
    expect(problems[0]).toContain('NEXT_PUBLIC_CONTACT_EMAIL: falta');
  });

  it('CENTRAL_IMAGES_URL es opcional (sin R2), pero con https:// si está', () => {
    expect(deployEnvProblems({ ...complete, CENTRAL_IMAGES_URL: undefined })).toEqual([]);
    expect(deployEnvProblems({ ...complete, CENTRAL_IMAGES_URL: 'http://images.test' })).toEqual([
      'CENTRAL_IMAGES_URL: debe empezar con https://',
    ]);
  });

  it('exige https:// en las URL de la central', () => {
    const problems = deployEnvProblems({ ...complete, CENTRAL_API_URL: 'http://localhost:8001' });
    expect(problems).toEqual(['CENTRAL_API_URL: debe empezar con https://']);
  });

  it('exige un secreto del BFF de al menos 32 caracteres', () => {
    expect(deployEnvProblems({ ...complete, BFF_SHARED_SECRET: 'corto' })).toEqual([
      'BFF_SHARED_SECRET: debe tener al menos 32 caracteres',
    ]);
  });
});

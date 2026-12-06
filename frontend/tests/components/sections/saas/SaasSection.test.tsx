import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SaasSection } from '@/components/sections/saas/SaasSection';
import type { SaasSolution } from '@/types/content';

const solution: SaasSolution = {
  id: 'ferrexie',
  name: 'Ferrexie',
  description: 'Gestión de ferreterías.',
  sector: { tags: ['Ferreterías'], tone: 'primary' },
  screenshots: [],
  modules: [],
};

describe('SaasSection', () => {
  it('muestra una tarjeta por SaaS publicado en la central', () => {
    render(<SaasSection id="soluciones" solutions={[solution]} />);
    expect(screen.getByRole('heading', { name: 'Ferrexie' })).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('sin SaaS publicados muestra un aviso, nunca soluciones de ejemplo', () => {
    render(<SaasSection id="soluciones" solutions={[]} />);
    expect(screen.getByRole('status')).toHaveTextContent('Muy pronto publicaremos');
    expect(screen.queryByRole('link', { name: /Ver detalle/ })).not.toBeInTheDocument();
  });

  it('si la central no responde muestra que no se pudo cargar', () => {
    render(<SaasSection id="soluciones" solutions={null} />);
    expect(screen.getByRole('alert')).toHaveTextContent('No pudimos cargar las soluciones');
    expect(screen.getByRole('link', { name: 'Escríbenos' })).toHaveAttribute('href', '/#contacto');
  });
});

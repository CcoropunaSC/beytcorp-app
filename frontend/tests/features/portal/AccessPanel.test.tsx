import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AccessPanel } from '@/features/portal/AccessPanel';
import type { TenancyResponse } from '@/lib/central/types';

function tenancy(overrides: Partial<TenancyResponse> = {}): TenancyResponse {
  return {
    id: 't1',
    state: 'active',
    product_name: 'Ferrexie',
    provisioned_at: '2026-11-15T03:10:34Z',
    app_url: 'https://app.ferrexie.pe',
    ...overrides,
  } as TenancyResponse;
}

describe('AccessPanel', () => {
  it('cuando está listo ofrece el enlace con un mensaje sin detalles internos', () => {
    render(<AccessPanel tenancy={tenancy()} />);
    expect(screen.getByText('Listo para ingresar')).toBeInTheDocument();
    expect(screen.getByText(/con tu usuario y contraseña de la aplicación/)).toBeInTheDocument();
    expect(screen.queryByText(/invitación|cuenta distinta|portal/)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a la aplicación' })).toHaveAttribute(
      'href',
      'https://app.ferrexie.pe',
    );
  });

  it('mientras el SaaS crea el tenant, avisa y no ofrece el enlace', () => {
    render(<AccessPanel tenancy={tenancy({ provisioned_at: null })} />);
    expect(screen.getByText('Preparando tu acceso…')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ir a la aplicación' })).not.toBeInTheDocument();
  });

  it('sin suscripción vigente, explica que el ingreso está bloqueado', () => {
    render(<AccessPanel tenancy={tenancy({ state: 'none' })} />);
    expect(screen.getByText('Sin acceso')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ir a la aplicación' })).not.toBeInTheDocument();
  });

  it('ofrece WhatsApp con el mensaje de renovación y el de ayuda para ingresar', () => {
    render(<AccessPanel tenancy={tenancy({ state: 'none' })} />);
    const texts = screen
      .getAllByRole('link', { name: /WhatsApp/i })
      .map((link) => new URL(link.getAttribute('href')!).searchParams.get('text'));
    expect(texts).toEqual([
      'Hola, Beytcorp. Quiero renovar mi suscripción de Ferrexie.',
      'Hola, Beytcorp. Necesito ayuda para ingresar a Ferrexie.',
    ]);
  });

  it('nunca muestra contraseñas', () => {
    const { container } = render(<AccessPanel tenancy={tenancy()} />);
    expect(container.textContent).not.toMatch(/contraseña:/i);
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AccordionItem } from '@/components/ui/accordion/AccordionItem';

describe('AccordionItem', () => {
  it('enlaza botón y panel con aria-controls y aria-labelledby', () => {
    render(
      <AccordionItem id="q1" title="¿Pregunta?" isOpen={false} onToggle={() => {}}>
        Respuesta
      </AccordionItem>,
    );
    const button = screen.getByRole('button', { name: '¿Pregunta?' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveAttribute('aria-controls', 'q1-panel');
    const panel = document.getElementById('q1-panel');
    expect(panel).toHaveAttribute('aria-labelledby', 'q1-trigger');
  });

  it('mantiene la respuesta en el HTML aunque esté cerrado (SEO)', () => {
    render(
      <AccordionItem id="q1" title="P" isOpen={false} onToggle={() => {}}>
        Respuesta visible para buscadores
      </AccordionItem>,
    );
    expect(document.body).toHaveTextContent('Respuesta visible para buscadores');
    expect(document.getElementById('q1-panel')).toHaveAttribute('inert');
  });

  it('abierto expone aria-expanded="true" y llama a onToggle al pulsar', async () => {
    const onToggle = vi.fn();
    render(
      <AccordionItem id="q1" title="P" isOpen onToggle={onToggle}>
        R
      </AccordionItem>,
    );
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('region', { name: 'P' })).not.toHaveAttribute('inert');
    await userEvent.click(button);
    expect(onToggle).toHaveBeenCalledOnce();
  });
});

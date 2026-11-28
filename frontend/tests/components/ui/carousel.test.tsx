import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Carousel } from '@/components/ui/carousel/Carousel';

const labels = ['Retail', 'Salud', 'Logística'];

function renderCarousel() {
  return render(
    <Carousel label="Soluciones" slideLabels={labels}>
      {labels.map((label) => (
        <p key={label}>Contenido {label}</p>
      ))}
    </Carousel>,
  );
}

// Las diapositivas inactivas son `inert`: se buscan por atributo, no por rol accesible.
function slide(name: string) {
  const element = document.querySelector(`[role="group"][aria-label="${name}"]`);
  if (!element) throw new Error(`No existe la diapositiva "${name}"`);
  return element;
}

describe('Carousel', () => {
  it('expone la región y etiqueta cada diapositiva', () => {
    renderCarousel();
    expect(screen.getByRole('region', { name: 'Soluciones' })).toHaveAttribute(
      'aria-roledescription',
      'carrusel',
    );
    expect(slide('1 de 3: Retail')).toHaveAttribute('aria-roledescription', 'diapositiva');
  });

  it('renderiza todas las diapositivas en el HTML y deja inactivas las ocultas', () => {
    renderCarousel();
    expect(document.body).toHaveTextContent('Contenido Logística');
    expect(slide('1 de 3: Retail')).not.toHaveAttribute('inert');
    expect(slide('2 de 3: Salud')).toHaveAttribute('inert');
    expect(slide('2 de 3: Salud')).toHaveAttribute('aria-hidden', 'true');
  });

  it('navega con siguiente/anterior de forma circular', async () => {
    renderCarousel();
    await userEvent.click(screen.getByRole('button', { name: 'Anterior' }));
    expect(slide('3 de 3: Logística')).not.toHaveAttribute('inert');
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(slide('1 de 3: Retail')).not.toHaveAttribute('inert');
  });

  it('selecciona por nombre y marca el activo con aria-current', async () => {
    renderCarousel();
    const button = screen.getByRole('button', { name: 'Mostrar Salud' });
    await userEvent.click(button);
    expect(button).toHaveAttribute('aria-current', 'true');
    expect(slide('2 de 3: Salud')).not.toHaveAttribute('inert');
  });

  it('responde a las flechas del teclado', () => {
    renderCarousel();
    const region = screen.getByRole('region', { name: 'Soluciones' });
    fireEvent.keyDown(region, { key: 'ArrowRight' });
    expect(slide('2 de 3: Salud')).not.toHaveAttribute('inert');
    fireEvent.keyDown(region, { key: 'ArrowLeft' });
    expect(slide('1 de 3: Retail')).not.toHaveAttribute('inert');
  });

  it('cambia de diapositiva con swipe', () => {
    const { container } = renderCarousel();
    const viewport = container.querySelector('.overflow-hidden') as HTMLElement;
    fireEvent.touchStart(viewport, { touches: [{ clientX: 300 }] });
    fireEvent.touchEnd(viewport, { changedTouches: [{ clientX: 100 }] });
    expect(slide('2 de 3: Salud')).not.toHaveAttribute('inert');
  });
});

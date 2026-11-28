import { initialUiState, useUiStore } from '@/store/ui.store';

describe('useUiStore', () => {
  beforeEach(() => useUiStore.setState(initialUiState));

  it('abre y cierra el menú móvil', () => {
    useUiStore.getState().toggleMobileMenu();
    expect(useUiStore.getState().isMobileMenuOpen).toBe(true);
    useUiStore.getState().toggleMobileMenu();
    expect(useUiStore.getState().isMobileMenuOpen).toBe(false);
  });

  it('closeMobileMenu siempre cierra', () => {
    useUiStore.getState().toggleMobileMenu();
    useUiStore.getState().closeMobileMenu();
    useUiStore.getState().closeMobileMenu();
    expect(useUiStore.getState().isMobileMenuOpen).toBe(false);
  });

  it('registra el estado de scroll', () => {
    useUiStore.getState().setScrolled(true);
    expect(useUiStore.getState().isScrolled).toBe(true);
  });
});

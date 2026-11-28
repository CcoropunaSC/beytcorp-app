import { create } from 'zustand';

export interface UiState {
  isMobileMenuOpen: boolean;
  isScrolled: boolean;
}

export interface UiActions {
  toggleMobileMenu: () => void;
  closeMobileMenu: () => void;
  setScrolled: (isScrolled: boolean) => void;
}

export const initialUiState: UiState = { isMobileMenuOpen: false, isScrolled: false };

export const useUiStore = create<UiState & UiActions>()((set) => ({
  ...initialUiState,
  toggleMobileMenu: () => set((state) => ({ isMobileMenuOpen: !state.isMobileMenuOpen })),
  closeMobileMenu: () => set({ isMobileMenuOpen: false }),
  setScrolled: (isScrolled) => set({ isScrolled }),
}));

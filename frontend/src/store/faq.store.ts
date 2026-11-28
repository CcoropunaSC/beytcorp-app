import { create } from 'zustand';

export interface FaqState {
  openIndex: number | null;
}

export interface FaqActions {
  /** Abre el panel indicado y cierra el resto; si ya estaba abierto, lo cierra. */
  toggle: (index: number) => void;
}

export const initialFaqState: FaqState = { openIndex: null };

export const useFaqStore = create<FaqState & FaqActions>()((set) => ({
  ...initialFaqState,
  toggle: (index) => set((state) => ({ openIndex: state.openIndex === index ? null : index })),
}));

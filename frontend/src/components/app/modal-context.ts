'use client';

import { createContext, useContext } from 'react';

/** Cierra el modal que contiene al formulario (los formularios validados lo usan al guardar). */
export const ModalContext = createContext<(() => void) | null>(null);

export function useModalClose(): (() => void) | null {
  return useContext(ModalContext);
}

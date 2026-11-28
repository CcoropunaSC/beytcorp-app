import { create } from 'zustand';
import {
  EMPTY_CONTACT_FORM,
  type ContactFormErrors,
  type ContactFormField,
  type ContactFormValues,
} from '@/features/contact/contact.schema';

export type ContactFormStatus = 'idle' | 'preparing' | 'opened' | 'error';

export interface ContactFormState {
  status: ContactFormStatus;
  values: ContactFormValues;
  errors: ContactFormErrors;
}

export interface ContactFormActions {
  /** Actualiza un campo y limpia su error para no mostrar mensajes obsoletos. */
  setField: (field: ContactFormField, value: string) => void;
  setErrors: (errors: ContactFormErrors) => void;
  setStatus: (status: ContactFormStatus) => void;
  reset: () => void;
}

export const initialContactFormState: ContactFormState = {
  status: 'idle',
  values: EMPTY_CONTACT_FORM,
  errors: {},
};

export const useContactFormStore = create<ContactFormState & ContactFormActions>()((set) => ({
  ...initialContactFormState,
  setField: (field, value) =>
    set((state) => ({
      values: { ...state.values, [field]: value },
      errors: { ...state.errors, [field]: undefined },
    })),
  setErrors: (errors) => set({ errors }),
  setStatus: (status) => set({ status }),
  reset: () => set(initialContactFormState),
}));

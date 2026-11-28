import { EMPTY_CONTACT_FORM } from '@/features/contact/contact.schema';
import { initialContactFormState, useContactFormStore } from '@/store/contact-form.store';

describe('useContactFormStore', () => {
  beforeEach(() => useContactFormStore.setState(initialContactFormState));

  it('actualiza un campo y limpia su error', () => {
    useContactFormStore.getState().setErrors({ name: 'Requerido', email: 'Inválido' });
    useContactFormStore.getState().setField('name', 'Ana');
    const { values, errors } = useContactFormStore.getState();
    expect(values.name).toBe('Ana');
    expect(errors.name).toBeUndefined();
    expect(errors.email).toBe('Inválido');
  });

  it('cambia de estado', () => {
    useContactFormStore.getState().setStatus('preparing');
    expect(useContactFormStore.getState().status).toBe('preparing');
  });

  it('reset vuelve al estado inicial', () => {
    const store = useContactFormStore.getState();
    store.setField('message', 'Hola');
    store.setErrors({ email: 'x' });
    store.setStatus('opened');
    useContactFormStore.getState().reset();
    expect(useContactFormStore.getState()).toMatchObject({
      status: 'idle',
      values: EMPTY_CONTACT_FORM,
      errors: {},
    });
  });
});

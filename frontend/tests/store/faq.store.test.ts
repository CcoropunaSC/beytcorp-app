import { initialFaqState, useFaqStore } from '@/store/faq.store';

describe('useFaqStore', () => {
  beforeEach(() => useFaqStore.setState(initialFaqState));

  it('mantiene un único panel abierto', () => {
    useFaqStore.getState().toggle(0);
    expect(useFaqStore.getState().openIndex).toBe(0);
    useFaqStore.getState().toggle(2);
    expect(useFaqStore.getState().openIndex).toBe(2);
  });

  it('cierra el panel si se vuelve a pulsar', () => {
    useFaqStore.getState().toggle(1);
    useFaqStore.getState().toggle(1);
    expect(useFaqStore.getState().openIndex).toBeNull();
  });
});

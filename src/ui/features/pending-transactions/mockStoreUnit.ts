import { vi } from 'vite-plus/test';

export function mockStoreUnit() {
  vi.doMock('store-unit', () => ({
    Store: class Store<T> {
      constructor(private state: T) {}
      getState() {
        return this.state;
      }
      setState(next: T) {
        this.state = next;
      }
    },
  }));
}

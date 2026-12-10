export interface SetStateAction<S> { (state: S): S }
export class Store<S> {
  private listeners = new Set<(state: S, previous: S) => void>();
  constructor(private state: S) {}
  getState() { return this.state; }
  setState(value: S | SetStateAction<S>) { const previous = this.state; this.state = typeof value === 'function' ? (value as SetStateAction<S>)(previous) : value; this.listeners.forEach((listener) => listener(this.state, previous)); }
  subscribe(listener: (state: S, previous: S) => void) { this.listeners.add(listener); return () => this.listeners.delete(listener); }
  on(_event: 'change', listener: (state: S, previous: S) => void) { return this.subscribe(listener); }
}
export class FormDataStore<S extends Record<string, unknown>> extends Store<S> { set<K extends keyof S>(key: K, value: S[K]) { this.setState((state) => ({ ...state, [key]: value })); } }

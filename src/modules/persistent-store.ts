import { Store } from '../shared/store/store';
import { BrowserStorage } from '../background/webapis/storage';
export class PersistentStore<T> extends Store<T> {
  static readSavedState<S>(key: string) { return BrowserStorage.get<S>(key); }
  private key: string;
  private loaded: Promise<void>;
  private readyToSave = false;
  private retrieve: (key: string) => Promise<T | undefined>;
  private save: (key: string, value: T) => Promise<void>;
  constructor(key: string, fallback: () => T);
  constructor(initial: T, key: string, options?: Partial<{ retrieve(key: string): Promise<T | undefined>; save(key: string, value: T): Promise<void> }>);
  constructor(first: string | T, second: string | (() => T), options: Partial<{ retrieve(key: string): Promise<T | undefined>; save(key: string, value: T): Promise<void> }> = {}) {
    const key = typeof first === 'string' ? first : second as string;
    const initial = typeof first === 'string' ? (second as () => T)() : first;
    super(initial);
    this.key = key;
    this.retrieve = options.retrieve || ((value) => PersistentStore.readSavedState<T>(value));
    this.save = options.save || ((value, state) => BrowserStorage.set(value, state));
    this.loaded = this.retrieve(key).then((value) => { if (value !== undefined) super.setState(value); this.readyToSave = true; });
  }
  override setState(value: T | ((state: T) => T)) { super.setState(value); if (this.readyToSave) void this.save(this.key, this.getState()); }
  async getSavedState() { await this.ready(); return this.getState(); }
  ready() { return this.loaded; }
  on(event: 'change', listener: (state: T) => void) { if (event !== 'change') throw new Error('Unsupported event'); return this.subscribe(listener); }
}

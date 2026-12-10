import { useSyncExternalStore } from 'react';
import type { Store } from './store';
export function useStore<State>(store: Pick<Store<State>, 'subscribe' | 'getState'>) { return useSyncExternalStore((listener) => store.subscribe(listener), () => store.getState()); }
export function useSelectorStore<T extends Record<string, unknown>, R>(store: Pick<Store<T>, 'subscribe' | 'getState'>, selector: (value: T) => R) { return selector(useStore(store)); }

import { preferenceStore, type State } from './preference-store';
const STORAGE_KEY = 'color-scheme-2022-12-26';
export function persist() { return preferenceStore.on('change', (state) => localStorage.setItem(STORAGE_KEY, JSON.stringify(state))); }
export function retrieve(): State | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : null;
}

import type { DevMenuState } from './store-types';
const KEY = 'dev-menu-overrides';
export function retrieve(): Partial<DevMenuState> | null {
  try { const value = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return value && typeof value === 'object' ? value : null; }
  catch { return null; }
}
export function save(state: DevMenuState) { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { return; } }

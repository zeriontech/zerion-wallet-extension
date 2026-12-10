import { Store } from 'src/shared/store/store';
import { retrieve } from './persistence';
export enum ThemePreference { system, light, dark }
export interface State { mode: ThemePreference; currency: string; hideBalances: boolean }
export const preferenceStore = new Store<State>({ mode: ThemePreference.system, currency: 'usd', hideBalances: false, ...(retrieve() ?? {}) });

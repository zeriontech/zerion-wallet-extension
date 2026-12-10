export * from './preference-store';
export * from './theme-store';
export * from './persistence';
export * from './Theme';
export * from './ThemeState';
export * from './ThemeStore';
import { persist } from './persistence';
import { followTheme } from './theme-store';
export function initialize() { followTheme(); persist(); }

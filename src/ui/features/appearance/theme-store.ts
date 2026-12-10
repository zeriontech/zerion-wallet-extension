import { preferenceStore, ThemePreference } from './preference-store';
import { ThemeStore } from './ThemeStore';
import { Theme } from './Theme';
import { applyTheme } from './applyTheme';

const media = window.matchMedia('(prefers-color-scheme: dark)');
const selectedTheme = () => preferenceStore.getState().mode === ThemePreference.system
  ? (media.matches ? Theme.dark : Theme.light)
  : (preferenceStore.getState().mode === ThemePreference.dark ? Theme.dark : Theme.light);
export const isSupported = true;
export const themeStore = new ThemeStore({ theme: selectedTheme() });
const sync = () => {
  const theme = selectedTheme();
  if (themeStore.getState().theme !== theme) themeStore.setState({ theme });
};
media.addEventListener('change', sync);
preferenceStore.on('change', sync);
const invertClassnames = ['.theme-dark-invert'];
export function registerInvertClassname(className: string) { invertClassnames.push(className); }
export function followTheme() {
  applyTheme(themeStore.getState().theme);
  return themeStore.on('change', ({ theme }) => applyTheme(theme));
}

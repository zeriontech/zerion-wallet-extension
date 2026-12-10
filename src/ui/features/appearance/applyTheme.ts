import s from 'src/ui/style/theme.module.css';
import { Theme } from './Theme';
export function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle(s['theme-dark'], theme === Theme.dark);
  document.body.style.setProperty('--default-background', 'var(--background)');
}

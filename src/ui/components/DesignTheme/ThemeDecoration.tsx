import React from 'react';
import { useStore } from 'src/shared/store/useStore';
import { ThemeStore, themeStore } from 'src/ui/features/appearance';
export function ThemeDecoration() {
  const theme = useStore(themeStore);
  return ThemeStore.isDark(theme) ? <div className="popup-only" style={{ position: 'fixed', inset: 0, borderInline: '1px solid var(--neutral-300)', pointerEvents: 'none', zIndex: 'var(--over-layout-index)' }} /> : null;
}

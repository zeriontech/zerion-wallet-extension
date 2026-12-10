import { useCallback } from 'react';
import type React from 'react';

export function useSearchKeyboardNavigation({ itemClassName, searchRef }: { itemClassName: string; searchRef: React.MutableRefObject<HTMLInputElement | null> }) {
  const focusSearchInput = useCallback(() => searchRef.current?.focus(), [searchRef]);
  const move = useCallback((step: number) => {
    const active = document.activeElement as HTMLElement | null;
    const current = active === searchRef.current ? -1 : Number(active?.dataset.index);
    if (!Number.isFinite(current)) return;
    if (current + step < 0) { focusSearchInput(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    document.querySelector<HTMLElement>(`[data-class='${itemClassName}'][data-index='${current + step}']`)?.focus();
  }, [focusSearchInput, itemClassName, searchRef]);
  return { selectNext: () => move(1), selectPrev: () => move(-1), focusSearchInput };
}

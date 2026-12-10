import { useSyncExternalStore } from 'react';
const subscribe = (callback: () => void) => { window.addEventListener('focus', callback); window.addEventListener('blur', callback); return () => { window.removeEventListener('focus', callback); window.removeEventListener('blur', callback); }; };
export function useWindowFocus() { return useSyncExternalStore(subscribe, () => document.hasFocus()); }

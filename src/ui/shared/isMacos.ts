export function isMacOS(): boolean { return typeof window !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(window.navigator.userAgent); }

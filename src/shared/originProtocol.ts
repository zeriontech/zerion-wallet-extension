export const ORIGIN_PROTOCOL = typeof navigator !== 'undefined' && /firefox/i.test(navigator.userAgent) ? 'moz-extension:' : 'chrome-extension:';

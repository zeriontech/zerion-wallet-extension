import React from 'react';

const names = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;
export function CountryFlag({ code, size = 24 }: { code: string; size?: number }) {
  const flag = String.fromCodePoint(...[...code.toUpperCase()].map((char) => 127397 + char.charCodeAt(0)));
  return <span role="presentation" style={{ display: 'block', minWidth: size, fontSize: size, lineHeight: 1 }}>{flag}</span>;
}
export function getCountryName(code: string): string {
  try { return names?.of(code.toUpperCase()) ?? code.toUpperCase(); } catch { return code.toUpperCase(); }
}

import React from 'react';

export function Callout({ children, style, ...props }: any) {
  return <aside {...props} style={{ padding: 12, borderRadius: 12, background: 'var(--neutral-200)', ...style }}>{children}</aside>;
}

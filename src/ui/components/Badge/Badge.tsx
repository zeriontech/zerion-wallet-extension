import React from 'react';

export function Badge({ children, style, ...props }: any) {
  return <span {...props} style={{ borderRadius: 999, padding: '2px 6px', background: 'var(--neutral-200)', ...style }}>{children}</span>;
}

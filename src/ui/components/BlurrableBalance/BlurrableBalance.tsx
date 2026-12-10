import React from 'react';

export function HiddenBalancePixels({ width = 72, height = 16, ...props }: any) {
  return <span aria-label="Hidden balance" {...props} style={{ display: 'inline-block', width, height, borderRadius: 4, background: 'var(--neutral-300)', ...props.style }} />;
}
export function BlurrableBalance({ children, className }: any) {
  return <span className={className}>{children}</span>;
}

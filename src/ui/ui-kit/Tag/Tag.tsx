import React from 'react';
export function Tag({
  kind = 'primary',
  style,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { kind?: 'primary' | 'positive' | 'negative' }) {
  return (
    <div
      data-kind={kind}
      style={{ display: 'inline-flex', borderRadius: 6, padding: '2px 6px', ...style }}
      {...props}
    />
  );
}

import React from 'react';
export function SquareElement({ render, style, ...props }: { render: (style: React.CSSProperties) => React.ReactNode } & React.HTMLProps<HTMLDivElement>) {
  return <div style={{ position: 'relative', aspectRatio: '1', display: 'flex', flexGrow: 1, alignItems: 'center', justifyContent: 'center', ...style }} {...props}>
    {render({ maxWidth: '100%', maxHeight: '100%', aspectRatio: '1', objectFit: 'contain' })}
  </div>;
}

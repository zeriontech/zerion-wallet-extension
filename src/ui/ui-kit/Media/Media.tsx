import React from 'react';
export function Media({ children, ratio = 1, style, ...props }: React.HTMLAttributes<HTMLDivElement> & { ratio?: number }) { return <div style={{ position: 'relative', aspectRatio: String(ratio), overflow: 'hidden', ...style }} {...props}>{children}</div>; }

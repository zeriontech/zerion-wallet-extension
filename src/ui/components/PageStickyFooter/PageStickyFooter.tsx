import React from 'react';
export function PageStickyFooter({ children, style }: React.HTMLAttributes<HTMLDivElement> & { lineColor?: string }) { return <footer style={{ position: 'sticky', bottom: 0, background: 'var(--background)', ...style }}>{children}</footer>; }

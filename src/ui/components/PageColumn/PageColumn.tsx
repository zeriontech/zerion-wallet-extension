import React from 'react';
export const PAGE_PADDING_INLINE = 16;
export function PageColumn({ style, paddingInline = PAGE_PADDING_INLINE, ...props }: React.HTMLAttributes<HTMLDivElement> & { paddingInline?: number }) { return <div style={{ paddingInline, flexGrow: 1, display: 'flex', flexDirection: 'column', ...style }} {...props} />; }
export function PagePaddingInline({ style, ...props }: React.HTMLAttributes<HTMLDivElement>) { return <div style={{ paddingInline: 'var(--column-padding-inline)', ...style }} {...props} />; }

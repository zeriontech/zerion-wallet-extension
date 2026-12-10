import React from 'react';
export function PageFullBleedColumn(props: React.HTMLAttributes<HTMLDivElement>) { return <div {...props} style={{ marginInline: 'calc(-1 * var(--column-padding-inline, 16px))', ...props.style }} />; }

import React from 'react';
export function PageFullBleedLine({ lineColor = 'var(--neutral-300)' }: { lineColor?: string }) { return <hr style={{ width: 'calc(100% + 32px)', marginInline: -16, border: 0, borderTop: `1px solid ${lineColor}` }} />; }

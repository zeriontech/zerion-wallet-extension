import React from 'react';
export function GradientBorder({ borderColor, borderWidth, borderRadius, backgroundColor, children }: any) { return <div style={{ background: borderColor, borderRadius, padding: borderWidth }}><div style={{ borderRadius: borderRadius - borderWidth, backgroundColor }}>{children}</div></div>; }

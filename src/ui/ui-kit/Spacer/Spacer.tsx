import React from 'react';
export function Spacer({ height, style, ...props }: { height: number } & React.HTMLProps<HTMLDivElement>) { return <div style={{ height, ...style }} {...props} />; }

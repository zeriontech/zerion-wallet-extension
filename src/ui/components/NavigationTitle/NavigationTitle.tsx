import React from 'react';
export function NavigationTitle({ children, title, ...props }: any) { return <h1 {...props}>{children ?? title}</h1>; }

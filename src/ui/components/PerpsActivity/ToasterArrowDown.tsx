import React from 'react';
export function ToasterArrowDown({ active = true }: any) { return <span aria-hidden style={{ opacity: active ? 1 : 0 }}>↓</span>; }

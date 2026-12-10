import React from 'react';
export const QUICK_AMOUNTS = [{ title: '30%', factor: 0.3 }, { title: '50%', factor: 0.5 }, { title: 'MAX', factor: 1 }];
export function QuickAmountButton({ children, onClick }: React.PropsWithChildren<{ onClick(): void }>) { return <button type="button" onClick={onClick} style={{ appearance: 'none', border: 0, background: 'none', color: 'var(--primary)' }}>{children}</button>; }

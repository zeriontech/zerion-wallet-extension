import React from 'react';
export type SecurityButtonKind = 'ok' | 'danger' | 'warning' | 'unknown' | 'loading';
export function SecurityStatusBackground() { return <div aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} />; }
export function SecurityStatusButton({ kind, title, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind: SecurityButtonKind; title: string }) { return <button data-kind={kind} {...props}><span aria-hidden="true">{kind === 'ok' ? '✓' : kind === 'loading' ? '…' : '!'}</span>{title}</button>; }

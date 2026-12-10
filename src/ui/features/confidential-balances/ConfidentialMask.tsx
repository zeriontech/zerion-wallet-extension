import React from 'react';
export function ConfidentialMask(props: any) { return <span aria-label="Confidential balance">{props.children ?? '••••'}</span>; }
export function ConfidentialNameLock({ size = 14 }: { size?: number }) { return <span aria-hidden style={{ fontSize: size }}>🔒</span>; }

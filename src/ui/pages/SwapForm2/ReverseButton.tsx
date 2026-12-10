import React from 'react';

export function MiddleLine() { return <div style={{ height: 2, width: '100%', background: 'var(--neutral-200)' }} />; }
export const ReverseButton = ({ onClick }: { onClick: () => void }) => <button type="button" aria-label="Reverse tokens" onClick={onClick}>⇅</button>;

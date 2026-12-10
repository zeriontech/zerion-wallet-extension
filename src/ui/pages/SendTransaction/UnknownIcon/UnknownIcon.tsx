import React from 'react';

export function UnknownIcon({ size }: { size: number }) {
  return (
    <span
      style={{
        display: 'inline-block',
        width: size,
        height: size,
        lineHeight: `${size}px`,
        textAlign: 'center',
      }}
    >
      ?
    </span>
  );
}

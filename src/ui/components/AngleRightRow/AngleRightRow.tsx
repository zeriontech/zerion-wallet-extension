import React from 'react';

export function AngleRightRow({ children, ...props }: any) {
  return <button type="button" {...props} style={{ display: 'flex', justifyContent: 'space-between', ...props.style }}>{children}<span aria-hidden>›</span></button>;
}

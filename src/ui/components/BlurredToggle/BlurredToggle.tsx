import React from 'react';

export function BlurredToggle({ children }: React.PropsWithChildren) {
  return <span style={{ filter: 'blur(var(--blurred-toggle, 0))' }}>{children}</span>;
}

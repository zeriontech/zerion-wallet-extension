import React from 'react';
export const VStack = ({ gap, style, ...props }: { gap: number } & React.HTMLProps<HTMLDivElement>) =>
  <div style={{ display: 'grid', gap, gridTemplateColumns: 'minmax(0, auto)', alignItems: 'start', ...style }} {...props} />;

import React from 'react';

export function AllowanceView({ children, value, ...props }: any) {
  return <section {...props}>{children ?? value}</section>;
}

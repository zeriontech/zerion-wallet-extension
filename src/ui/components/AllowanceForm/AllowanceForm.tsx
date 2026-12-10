import React from 'react';

export function AllowanceForm({ children, ...props }: any) {
  return <form {...props}>{children}</form>;
}

import React from 'react';
export function Radio(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label>
      <input type="radio" {...props} />
      <span aria-hidden="true" />
    </label>
  );
}
export function RadioCard({ children, ...props }: React.HTMLProps<HTMLInputElement>) {
  return (
    <label>
      <input type="radio" name="purchaseType" {...props} />
      <div>{children}</div>
    </label>
  );
}

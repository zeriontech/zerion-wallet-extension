import React from 'react';
export const UnstyledInput = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ style, ...props }, ref) => <input type="text" ref={ref} style={{ border: 0, padding: 0, background: 'none', color: 'inherit', font: 'inherit', outline: 0, ...style }} {...props} />);

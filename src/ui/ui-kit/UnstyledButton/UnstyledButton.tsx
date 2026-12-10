import React from 'react';
export const UnstyledButton = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(({ style, ...props }, ref) => <button ref={ref} style={{ appearance: 'none', border: 0, padding: 0, background: 'none', color: 'inherit', font: 'inherit', ...style }} {...props} />);

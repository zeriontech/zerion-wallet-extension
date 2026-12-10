import React from 'react';
export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> { boxHeight?: 40 | 44; error?: boolean }
export const Input = React.forwardRef<HTMLInputElement, InputProps>(({ boxHeight = 44, error = false, style, ...props }, ref) => <input ref={ref} aria-invalid={error || undefined} style={{ height: boxHeight, ...style }} {...props} />);

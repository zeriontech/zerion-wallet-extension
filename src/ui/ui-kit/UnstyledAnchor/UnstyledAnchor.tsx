import React from 'react';
export const UnstyledAnchor = React.forwardRef<HTMLAnchorElement, React.AnchorHTMLAttributes<HTMLAnchorElement>>(({ style, ...props }, ref) => <a ref={ref} style={{ color: 'inherit', textDecoration: 'none', ...style }} {...props} />);

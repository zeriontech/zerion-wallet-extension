import React from 'react';
import { Link, type LinkProps } from 'react-router-dom';
export const UnstyledLink = React.forwardRef<HTMLAnchorElement, LinkProps>(({ style, ...props }, ref) => <Link ref={ref} style={{ color: 'inherit', textDecoration: 'none', ...style }} {...props} />);

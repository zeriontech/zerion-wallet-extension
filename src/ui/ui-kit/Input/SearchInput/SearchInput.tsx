import React from 'react';
import { Input, type InputProps } from '../Input';
export const SearchInput = React.forwardRef<HTMLInputElement, InputProps>((props, ref) => <Input type="search" {...props} style={{ paddingLeft: 40, ...props.style }} ref={ref} />);

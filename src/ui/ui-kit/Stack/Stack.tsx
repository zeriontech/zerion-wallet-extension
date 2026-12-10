import React from 'react';
import { HStack } from '../HStack';
import { VStack } from '../VStack';
export const Stack = React.forwardRef<
  HTMLDivElement,
  { gap: number; direction: 'vertical' | 'horizontal' } & React.HTMLAttributes<HTMLDivElement>
>(({ direction, ...props }, ref) =>
  direction === 'horizontal' ? <HStack ref={ref} {...props} /> : <VStack ref={ref} {...props} />,
);

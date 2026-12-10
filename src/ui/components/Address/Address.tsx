import React from 'react';
import { truncateAddress } from 'src/ui/shared/truncateAddress';

export function Address({ value, address, ...props }: any) {
  const text = value ?? address ?? '';
  return <span title={text} {...props}>{truncateAddress(text)}</span>;
}

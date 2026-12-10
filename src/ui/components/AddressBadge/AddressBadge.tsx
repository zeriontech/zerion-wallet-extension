import React from 'react';
import { Address } from '../Address';

export function AddressBadge({ address, children, ...props }: any) {
  return <span {...props}>{children ?? <Address value={address} />}</span>;
}

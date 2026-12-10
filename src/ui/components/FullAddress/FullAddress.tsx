import React from 'react';

export function FullAddress({ address, className }: { address: string; kind?: unknown; color?: string; className?: string }) {
  return <span className={className} title={address}><span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{address.slice(0, -6)}</span><span>{address.slice(-6)}</span></span>;
}

import React from 'react';

export function NetworkDistributionChart({ address }: { address: string }) {
  return <section data-address={address} aria-label="Network distribution" />;
}

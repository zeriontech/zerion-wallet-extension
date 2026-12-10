import React from 'react';

export function ProtocolDistributionChart({ address }: { address: string }) {
  return <section data-address={address} aria-label="Protocol distribution" />;
}

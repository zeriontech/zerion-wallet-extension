import React from 'react';

export function DepositFormSkeleton({ address }: { address?: string }) {
  return <main aria-busy="true"><h1>Buy</h1>{address ? <span>{address}</span> : null}<span>Loading…</span></main>;
}

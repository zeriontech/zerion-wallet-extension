import React from 'react';

export function AssetHistory({ fungibleId, address }: { fungibleId: string; address: string }) {
  return (
    <section data-address={address} data-fungible-id={fungibleId}>
      <h3>History</h3>
    </section>
  );
}

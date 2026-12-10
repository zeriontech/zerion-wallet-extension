import React from 'react';
import { RiskDisclosureBlock } from '../Blocks/RiskDisclosureBlock';

export function DepositFormSkeleton() {
  return (
    <section aria-busy="true">
      <div style={{ height: 128 }} />
      <p>Funds may take a few minutes to settle on Hyperliquid.</p>
      <RiskDisclosureBlock />
    </section>
  );
}

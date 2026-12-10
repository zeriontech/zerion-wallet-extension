import React, { useState } from 'react';
import { RiskDisclosureBlock } from '../Blocks/RiskDisclosureBlock';

export function PerpsDeposit() {
  const [amount, setAmount] = useState('');
  return (
    <main>
      <h1>Deposit</h1>
      <label>
        Pay with
        <input
          aria-label="Deposit amount"
          inputMode="decimal"
          value={amount}
          onChange={(event) => setAmount(event.currentTarget.value.replace(/[^\d.]/g, ''))}
        />
      </label>
      <section>
        <strong>USDC</strong>
        <small> on Hyperliquid</small>
      </section>
      <p>Funds may take a few minutes to settle on Hyperliquid.</p>
      <RiskDisclosureBlock />
      <button type="button" disabled={!Number(amount)}>
        Deposit
      </button>
    </main>
  );
}

import React, { useState } from 'react';

export function PerpsWithdraw() {
  const [amount, setAmount] = useState('');
  const value = Number(amount);
  const error = amount && value < 5 ? 'Minimum withdrawal is $5.00' : null;
  return (
    <main>
      <h1>Withdraw</h1>
      <label>
        Amount
        <input
          inputMode="decimal"
          value={amount}
          onChange={(event) => setAmount(event.currentTarget.value.replace(/[^\d.]/g, ''))}
        />
      </label>
      {error ? <p role="alert">{error}</p> : null}
      <button type="button" disabled={!value || Boolean(error)}>
        Withdraw
      </button>
    </main>
  );
}

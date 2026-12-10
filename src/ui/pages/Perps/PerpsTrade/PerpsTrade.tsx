import React from 'react';
import { useParams } from 'react-router-dom';
import { useTradeFormState } from './useTradeFormState';

export function PerpsTrade() {
  const { perp_id: coin = '' } = useParams();
  const { state, updateState, clearForm } = useTradeFormState();
  return (
    <main>
      <h1>Trade {decodeURIComponent(coin)}</h1>
      <div role="group">
        <button type="button" onClick={() => updateState({ mode: 'open', side: 'long' })}>
          Long
        </button>
        <button type="button" onClick={() => updateState({ mode: 'open', side: 'short' })}>
          Short
        </button>
      </div>
      <label>
        Amount
        <input
          inputMode="decimal"
          value={state.inputAmount}
          onChange={(event) => updateState({ inputAmount: event.currentTarget.value })}
        />
      </label>
      <button type="button" onClick={() => clearForm()}>
        Reset
      </button>
    </main>
  );
}

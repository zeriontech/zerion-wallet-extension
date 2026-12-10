import React, { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

export function SwapForm2() {
  const [params, setParams] = useSearchParams();
  const update = useCallback((key: string, value: string) => {
    setParams((current) => { const next = new URLSearchParams(current); if (value) next.set(key, value); else next.delete(key); return next; }, { replace: true });
  }, [setParams]);
  const input = params.get('inputAmount') ?? '';
  return <main><h1>Swap</h1><section><label>Pay<input inputMode="decimal" value={input} onChange={(event) => update('inputAmount', event.currentTarget.value)} /></label><button type="button" onClick={() => { const inputChain = params.get('inputChain') ?? ''; const outputChain = params.get('outputChain') ?? ''; update('inputChain', outputChain); update('outputChain', inputChain); }}>Reverse</button><label>Receive<input readOnly value="" /></label></section><button type="button" disabled={!Number(input)}>Review swap</button></main>;
}

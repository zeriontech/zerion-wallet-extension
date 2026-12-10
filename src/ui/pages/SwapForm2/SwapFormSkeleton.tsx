import React from 'react';

export function SwapFormSkeleton() { return <main aria-busy="true"><h1>Swap</h1><p>Loading…</p></main>; }
export function SwapFormError({ onReload }: { onReload?: () => void }) { return <main role="alert"><h1>Unable to load swap</h1>{onReload ? <button onClick={onReload}>Reload</button> : null}</main>; }

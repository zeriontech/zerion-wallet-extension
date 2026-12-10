import React, { createContext, useContext } from 'react';

const HistoryRefetchContext = createContext<() => void>(() => undefined);

export function useRefetchHistory(): () => void {
  return useContext(HistoryRefetchContext);
}

export function HistoryList({
  selectedChain,
  onChainChange,
}: {
  selectedChain: string | null;
  onChainChange: (value: string | null) => void;
}) {
  return (
    <HistoryRefetchContext.Provider value={() => undefined}>
      <section data-chain={selectedChain || 'all'}>
        <header>
          <h2>History</h2>
          {selectedChain ? <button onClick={() => onChainChange(null)}>All Networks</button> : null}
        </header>
      </section>
    </HistoryRefetchContext.Provider>
  );
}

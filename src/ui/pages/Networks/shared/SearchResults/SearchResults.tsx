import React from 'react';
export function SearchResults({ query, testnetMode }: { query: string; testnetMode: boolean }) {
  return (
    <section>
      <h2>Search results</h2>
      <p>{query || (testnetMode ? 'Testnets' : 'Networks')}</p>
    </section>
  );
}

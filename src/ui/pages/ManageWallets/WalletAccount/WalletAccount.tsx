import React from 'react';
import { useParams } from 'react-router-dom';
export function WalletAccount() {
  const { address } = useParams();
  return (
    <main>
      <h1>Wallet</h1>
      <p>{address}</p>
      <a href={`/reveal-private-key?address=${address ?? ''}`}>Reveal Private Key</a>
    </main>
  );
}

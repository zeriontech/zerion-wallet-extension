import React from 'react';
import { useParams } from 'react-router-dom';
export function WalletGroup() {
  const { groupId } = useParams();
  if (!groupId) throw new Error('Group Id is required for this view');
  return (
    <main>
      <h1>Wallet Group</h1>
      <p>{groupId}</p>
    </main>
  );
}

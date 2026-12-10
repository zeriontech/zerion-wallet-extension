import React from 'react';
import { DetailRow } from './DetailRow';

export function NonceLine2({ transaction, userNonce, onChange }: any) {
  const value = userNonce ?? transaction.nonce ?? '—';
  return <DetailRow label="Nonce" value={value} onClick={() => onChange?.(userNonce)} />;
}

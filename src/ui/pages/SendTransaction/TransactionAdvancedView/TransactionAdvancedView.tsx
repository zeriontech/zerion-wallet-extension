import React, { useMemo } from 'react';
import type { IncomingTransaction } from 'src/modules/ethereum/types/IncomingTransaction';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import type { AnyAddressAction } from 'src/modules/ethereum/transactions/addressAction';
import type { InterpretResponse } from 'src/modules/zerion-api/requests/wallet-simulate-transaction';
import type { StringBase64 } from 'src/shared/types/StringBase64';
import type { OneOf } from 'src/shared/type-utils/OneOf';

export type AdvancedViewTransaction = OneOf<{ evm: IncomingTransaction; solana: StringBase64[] }>;

export function TransactionAdvancedView({ transaction, onCopyData }: {
  network: NetworkInfo;
  transaction: AdvancedViewTransaction;
  interpretation?: InterpretResponse | null;
  addressAction: AnyAddressAction | null;
  onCopyData?: () => void;
}) {
  const raw = useMemo(() => transaction.evm
    ? JSON.stringify(transaction.evm, null, 2)
    : transaction.solana.length === 1 ? transaction.solana[0] : JSON.stringify(transaction.solana, null, 2), [transaction]);
  return <div><pre>{raw}</pre><button type="button" onClick={() => { void navigator.clipboard?.writeText(raw); onCopyData?.(); }}>Copy Raw Data</button></div>;
}

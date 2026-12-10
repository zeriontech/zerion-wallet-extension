import React from 'react';
import type { MultichainTransaction } from 'src/shared/types/MultichainTransaction';
import type { LocalAddressAction } from 'src/modules/ethereum/transactions/addressAction';

export function TransactionSimulation({ txInterpretQuery, fallbackAddressAction, onOpenAllowanceForm }: {
  address: string; transaction: MultichainTransaction; txInterpretQuery: any; customAllowanceValueBase?: string;
  onOpenAllowanceForm?: () => void; fallbackAddressAction: LocalAddressAction | null;
}) {
  const action = txInterpretQuery.data?.data?.action ?? fallbackAddressAction;
  if (!action) return <p>loading...</p>;
  return <section><strong>{(action as any).type?.displayValue ?? 'Transaction'}</strong>{(action as any).label?.displayTitle ? <p>{(action as any).label.displayTitle}</p> : null}{onOpenAllowanceForm ? <button type="button" onClick={onOpenAllowanceForm}>Edit</button> : null}</section>;
}

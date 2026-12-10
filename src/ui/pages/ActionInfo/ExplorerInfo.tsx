import React, { useMemo } from 'react';
import type { ActionTransaction } from 'src/modules/zerion-api/requests/wallet-get-actions';
import { NetworkIcon } from 'src/ui/components/NetworkIcon';
import { prepareForHref } from 'src/ui/shared/prepareForHref';
import { useCopyToClipboard } from 'src/ui/shared/useCopyToClipboard';

export function ExplorerInfo({
  transaction,
}: {
  transaction:
    | ActionTransaction
    | {
        chain: ActionTransaction['chain'];
        hash: string;
        explorerUrl: string | null;
      };
}) {
  const { handleCopy, isSuccess } = useCopyToClipboard({ text: transaction.hash });
  const explorerUrl = useMemo(
    () =>
      transaction.explorerUrl ? prepareForHref(transaction.explorerUrl)?.toString() : undefined,
    [transaction.explorerUrl],
  );
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      <NetworkIcon src={transaction.chain.iconUrl} size={24} name={transaction.chain.name} />
      <strong style={{ marginRight: 'auto' }}>{transaction.chain.name}</strong>
      {explorerUrl ? (
        <a href={explorerUrl} target="_blank" rel="noopener noreferrer">
          Explorer
        </a>
      ) : null}
      {transaction.hash ? (
        <button type="button" onClick={handleCopy}>
          {isSuccess ? 'Copied' : 'Hash'}
        </button>
      ) : null}
    </div>
  );
}

import React from 'react';
import type {
  ActionType,
  Approval,
  Collection,
  NFTPreview,
  Transfer,
} from 'src/modules/zerion-api/requests/wallet-get-actions';
import type { Fungible } from 'src/modules/zerion-api/types/Fungible';

export const TRANSACTION_ICON_SIZE = 36;
export const TRANSACTION_SMALL_ICON_SIZE = 27;
export const transactionIconStyle = { width: TRANSACTION_ICON_SIZE, height: TRANSACTION_ICON_SIZE };

export function TransactionTypeIcon({
  type,
  size = TRANSACTION_ICON_SIZE,
}: {
  type: ActionType;
  size?: number;
}) {
  return (
    <span
      aria-label={type}
      style={{
        display: 'inline-grid',
        placeItems: 'center',
        width: size,
        height: size,
        borderRadius: '50%',
      }}
    >
      {type.slice(0, 1).toUpperCase()}
    </span>
  );
}

export function HistoryAssetIcon({
  fungible,
  nft,
  collection,
  type,
  size,
}: {
  fungible: Fungible | null;
  nft: NFTPreview | null;
  collection: Collection | null;
  type: ActionType;
  size: number;
}) {
  const label = fungible?.symbol || nft?.metadata?.name || collection?.name;
  return label ? (
    <span aria-label={label} style={{ width: size, height: size }}>
      {label.slice(0, 1)}
    </span>
  ) : (
    <TransactionTypeIcon type={type} size={size} />
  );
}

export function TransactionItemIcon({
  addressAction,
}: {
  addressAction: {
    content: { approvals: Approval[] | null; transfers: Transfer[] | null } | null;
    type: { value: ActionType };
  };
}) {
  const content = addressAction.content;
  const transfer = content?.transfers?.[0];
  const approval = content?.approvals?.[0];
  return (
    <HistoryAssetIcon
      fungible={transfer?.fungible || approval?.fungible || null}
      nft={transfer?.nft || approval?.nft || null}
      collection={approval?.collection || null}
      type={addressAction.type.value}
      size={TRANSACTION_ICON_SIZE}
    />
  );
}

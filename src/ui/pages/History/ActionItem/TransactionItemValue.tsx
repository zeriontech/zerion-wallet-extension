import React from 'react';
import type {
  ActionDirection,
  ActionType,
  Amount,
  Approval,
  NFTPreview,
  Transfer,
} from 'src/modules/zerion-api/requests/wallet-get-actions';
import type { Fungible } from 'src/modules/zerion-api/types/Fungible';
import { formatCurrencyValue } from 'src/shared/units/formatCurrencyValue';
import { formatTokenValue } from 'src/shared/units/formatTokenValue';
import { minus } from 'src/shared/typography';

type Kind = string;
const sign = (amount: Amount | null, direction: ActionDirection | null) =>
  amount?.value && direction ? (direction === 'in' ? '+' : minus) : '';

export function HistoryTokenValue({
  actionType,
  amount,
  fungible,
  direction,
}: {
  actionType: ActionType;
  amount: Amount | null;
  fungible: Fungible;
  direction: ActionDirection | null;
  withLink: boolean;
  kind: Kind;
}) {
  const quantity = actionType === 'revoke' ? null : amount?.quantity;
  return (
    <span title={quantity || undefined}>
      {amount?.encrypted ? '••••' : `${sign(amount, direction)}${quantity || ''}`}{' '}
      {fungible.symbol || fungible.name}
    </span>
  );
}

export function HistoryNFTValue({
  amount,
  nft,
  direction,
}: {
  amount: Amount | null;
  nft: NFTPreview;
  direction: ActionDirection | null;
  withLink?: boolean;
  kind: Kind;
}) {
  const quantity = amount?.quantity;
  const count =
    quantity && Number(quantity) > 1
      ? `${sign(amount, direction)}${formatTokenValue(quantity)} `
      : '';
  return (
    <span>
      {count}
      {nft.metadata?.name || 'NFT'}
    </span>
  );
}

export function HistoryItemValue({
  actionType,
  transfers,
  withLink,
  kind,
}: {
  actionType: ActionType;
  transfers?: Transfer[];
  withLink: boolean;
  kind: Kind;
}) {
  if (!transfers?.length) return null;
  if (transfers.length > 1)
    return (
      <span>
        {transfers[0].direction === 'out' ? minus : '+'}
        {transfers.length} assets
      </span>
    );
  const transfer = transfers[0];
  return transfer.nft ? (
    <HistoryNFTValue
      amount={transfer.amount}
      nft={transfer.nft}
      direction={transfer.direction}
      withLink={withLink}
      kind={kind}
    />
  ) : transfer.fungible ? (
    <HistoryTokenValue
      actionType={actionType}
      amount={transfer.amount}
      fungible={transfer.fungible}
      direction={transfer.direction}
      withLink={withLink}
      kind={kind}
    />
  ) : null;
}

export function HistoryApprovalValue({ approvals }: { approvals: Approval[]; withLink: boolean }) {
  if (!approvals.length) return null;
  if (approvals.length > 1) return <span>{approvals.length} assets</span>;
  const item = approvals[0];
  return (
    <span>
      {item.nft?.metadata?.name ||
        item.fungible?.name ||
        item.fungible?.symbol ||
        item.collection?.name ||
        null}
    </span>
  );
}

export function TransactionCurrencyValue({
  transfers,
  currency,
}: {
  transfers?: Transfer[];
  currency: string;
  kind: Kind;
}) {
  if (transfers?.length !== 1 || transfers[0].amount?.value == null) return null;
  if (transfers[0].amount?.encrypted) return <span>••••</span>;
  return <span>{formatCurrencyValue(transfers[0].amount.value, 'en', currency)}</span>;
}

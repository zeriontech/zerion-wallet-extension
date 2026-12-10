import React from 'react';
import type { AddressAction } from 'src/modules/zerion-api/requests/wallet-get-actions';
import { HistoryApprovalValue, HistoryItemValue } from './TransactionItemValue';

type Action =
  | AddressAction
  | (Record<string, unknown> & {
      id: string;
      type: AddressAction['type'];
      content: AddressAction['content'];
      status: AddressAction['status'];
    });

export function ActionItemValue({
  actionType,
  content,
  testnetMode,
}: {
  actionType: AddressAction['type']['value'];
  content: AddressAction['content'];
  testnetMode: boolean;
}) {
  const incoming = content?.transfers?.filter((item) => item.direction === 'in') ?? [];
  const outgoing = content?.transfers?.filter((item) => item.direction === 'out') ?? [];
  const transfers = incoming.length ? incoming : outgoing;
  return (
    <span data-testnet={testnetMode || undefined}>
      {transfers.length ? (
        <HistoryItemValue
          actionType={actionType}
          transfers={transfers}
          withLink={!testnetMode}
          kind="body/regular"
        />
      ) : (
        <HistoryApprovalValue approvals={content?.approvals ?? []} withLink={!testnetMode} />
      )}
    </span>
  );
}

export function ActionItem({
  addressAction,
  testnetMode,
}: {
  addressAction: Action;
  testnetMode: boolean;
}) {
  return (
    <div data-action-id={addressAction.id}>
      <strong>{addressAction.type.displayValue}</strong>
      <ActionItemValue
        actionType={addressAction.type.value}
        content={addressAction.content}
        testnetMode={testnetMode}
      />
    </div>
  );
}

import React from 'react';
import type { LocalAddressAction } from 'src/modules/ethereum/transactions/addressAction';
import type { LocalActionContentRequest } from 'src/modules/ethereum/transactions/addressAction/creators';
import { ActionItem } from './ActionItem';

export function LocalActionItem({ addressAction, testnetMode }: { addressAction: LocalAddressAction; contentRequest: LocalActionContentRequest; testnetMode: boolean }) {
  return <ActionItem addressAction={addressAction as any} testnetMode={testnetMode} />;
}

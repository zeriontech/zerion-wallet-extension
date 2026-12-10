import React, { useMemo } from 'react';
import type { ActionType } from 'src/modules/zerion-api/requests/wallet-get-actions';
import type { BlockchainType } from 'src/shared/wallet/classifiers';
import { useSearchParamsObj } from 'src/ui/shared/forms/useSearchParamsObj';

export type HistorySearchParams = Record<string, string | undefined> & {
  date?: string;
  chain?: string;
  actionTypes?: string;
  assetTypes?: string;
};
const named = new Set(['trade', 'mint', 'send', 'receive']);
const others: ActionType[] = [
  'execute',
  'burn',
  'deposit',
  'withdraw',
  'approve',
  'revoke',
  'deploy',
  'cancel',
  'borrow',
  'repay',
  'stake',
  'unstake',
  'claim',
  'batch_execute',
];

export function useHistoryFilterParams() {
  const [searchParams, setSearchParams] = useSearchParamsObj<HistorySearchParams>();
  const actionTypeKeys = useMemo(
    () => searchParams.actionTypes?.split(',').filter(Boolean) ?? [],
    [searchParams.actionTypes],
  );
  const actionTypes = useMemo(
    () =>
      actionTypeKeys.flatMap((key) =>
        key === 'others' ? others : named.has(key) ? [key as ActionType] : [],
      ),
    [actionTypeKeys],
  );
  const assetTypes = useMemo(
    () =>
      searchParams.assetTypes === 'fungible' || searchParams.assetTypes === 'nft'
        ? [searchParams.assetTypes]
        : [],
    [searchParams.assetTypes],
  );
  return {
    searchParams,
    setSearchParams,
    actionTypes,
    actionTypeKeys,
    assetTypes,
    assetTypeParam: searchParams.assetTypes,
    hasActiveFilters: Boolean(searchParams.actionTypes || searchParams.assetTypes),
  };
}

export function HistoryFiltersButton({
  hasActiveFilters,
  selectedChain,
  onChainChange,
  date,
  onDateChange,
  actionTypeKeys,
  assetTypeParam,
  onActionTypesChange,
  onAssetTypeChange,
  onResetAll,
}: {
  hasActiveFilters: boolean;
  selectedChain: string | null;
  onChainChange: (value: string | null) => void;
  addressType: BlockchainType | null;
  date: string | undefined;
  onDateChange: (date: Date | null) => void;
  actionTypeKeys: string[];
  assetTypeParam: string | undefined;
  onActionTypesChange: (keys: string[]) => void;
  onAssetTypeChange: (value: string) => void;
  onResetAll: () => void;
}) {
  return (
    <details>
      <summary>Filters{hasActiveFilters || selectedChain || date ? ' •' : ''}</summary>
      <button onClick={() => onChainChange(null)}>All Networks</button>
      <button onClick={() => onDateChange(null)}>Any Date</button>
      <button onClick={() => onActionTypesChange(actionTypeKeys)}>Transaction Types</button>
      <button onClick={() => onAssetTypeChange(assetTypeParam || 'all')}>Asset Type</button>
      <button onClick={onResetAll}>Reset All</button>
    </details>
  );
}

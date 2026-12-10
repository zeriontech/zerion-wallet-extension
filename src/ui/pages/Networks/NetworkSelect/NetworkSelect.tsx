import React from 'react';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import type { Networks } from 'src/modules/networks/Networks';
import type { BlockchainType } from 'src/shared/wallet/classifiers';

export function NetworkSelect({ value, onChange, onChangeEffect, renderButton }: {
  value: string; standard?: BlockchainType | 'all'; onChange: (value: string) => void; onChangeEffect?: (value: string) => void;
  renderButton?(params: { value: string; openDialog(): void; networks: Networks | null; networksAreLoading: boolean }): React.ReactNode;
  dialogRootNode?: HTMLElement; filterPredicate?: (network: NetworkInfo) => boolean; showAllNetworksOption?: boolean; showEcosystemHint: boolean;
}) {
  const openDialog = () => { onChangeEffect?.(value); onChange(value); };
  return <>{renderButton ? renderButton({ value, openDialog, networks: null, networksAreLoading: false }) : <button type="button" onClick={openDialog}>{value === 'all' ? 'All Networks' : value}</button>}</>;
}

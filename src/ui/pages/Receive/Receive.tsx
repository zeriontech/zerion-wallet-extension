import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { invariant } from 'src/shared/invariant';
import { useBackgroundKind } from 'src/ui/components/Background';
import { NavigationTitle } from 'src/ui/components/NavigationTitle';
import { PageBottom } from 'src/ui/components/PageBottom';
import { PageColumn } from 'src/ui/components/PageColumn';
import { WalletSelectButton } from 'src/ui/components/WalletSelectButton';
import { walletPort } from 'src/ui/shared/channels';
import { useAddressParams } from 'src/ui/shared/user-address/useAddressParams';
import { AddressBackground } from './AddressBackground';
import { AddressDetails } from './AddressDetails';
import { useReceiveSurfaceVariables } from './surface';
import * as styles from './styles.module.css';

export function Receive() {
  useBackgroundKind({ kind: 'transparent' });
  const [params] = useSearchParams();
  const current = useAddressParams().singleAddress;
  const address = params.get('address') || current;
  invariant(address, 'address param is required');
  const wallet = useQuery({ queryKey: ['wallet/uiGetWalletByAddress', address], queryFn: () => walletPort.request('uiGetWalletByAddress', { address, groupId: null }) as Promise<{ name?: string | null } | null>, suspense: false });
  return <div className={styles.surface} style={useReceiveSurfaceVariables()}>
    <AddressBackground address={address} />
    <NavigationTitle title="Receive"><span>Receive</span><WalletSelectButton address={address} clearSearchParams={['address']} /></NavigationTitle>
    <PageColumn><div style={{ marginBlock: 'auto' }}><AddressDetails address={address} walletName={wallet.data?.name} /></div><PageBottom /></PageColumn>
  </div>;
}

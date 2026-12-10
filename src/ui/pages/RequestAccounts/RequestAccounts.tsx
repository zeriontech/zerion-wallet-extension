import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { invariant } from 'src/shared/invariant';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import type { Permission } from 'src/shared/types/Permission';
import type { WalletGroup } from 'src/shared/types/WalletGroup';
import { assertKnownEcosystems, isMatchForEcosystem } from 'src/shared/wallet/shared';
import { SiteFaviconImg } from 'src/ui/components/SiteFaviconImg';
import { WalletAvatar } from 'src/ui/components/WalletAvatar';
import { walletPort, windowPort } from 'src/ui/shared/channels';

class NoWalletForEcosystemError extends Error {}

export function RequestAccounts() {
  const [params] = useSearchParams();
  const origin = params.get('origin');
  const windowId = params.get('windowId');
  const ecosystem = params.get('ecosystem') || 'evm';
  assertKnownEcosystems([ecosystem]);
  invariant(origin, 'origin get-parameter is required');
  invariant(windowId, 'windowId get-parameter is required');

  const prepared = useQuery({
    queryKey: ['prepareRequestAccountsViewData', ecosystem],
    retry: 1,
    useErrorBoundary: false,
    queryFn: async () => {
      const current = await walletPort.request<string, undefined, ExternallyOwnedAccount | null>('uiGetCurrentWallet');
      const groups = await walletPort.request<string, undefined, WalletGroup[] | null>('uiGetWalletGroups');
      const eligible = groups?.filter((group) => group.walletContainer.wallets.some((wallet) => isMatchForEcosystem(wallet.address, ecosystem))) ?? [];
      const wallet = current && isMatchForEcosystem(current.address, ecosystem)
        ? current
        : eligible.flatMap((group) => group.walletContainer.wallets).find((item) => isMatchForEcosystem(item.address, ecosystem));
      if (!wallet) throw new NoWalletForEcosystemError(ecosystem);
      return { wallet, groups: eligible };
    },
  });
  const [selectedAddress, setSelectedAddress] = useState<string>();
  const wallets = useMemo(() => prepared.data?.groups.flatMap((group) => group.walletContainer.wallets) ?? [], [prepared.data]);
  const selected = wallets.find((wallet) => wallet.address === selectedAddress) ?? prepared.data?.wallet;
  const permissions = useQuery({
    queryKey: ['getOriginPermissions'],
    queryFn: () => walletPort.request<string, undefined, Record<string, Permission>>('getOriginPermissions'),
    enabled: Boolean(selected),
    suspense: false,
    retry: false,
  });
  useEffect(() => {
    if (selected && permissions.data?.[origin]?.addresses.includes(normalizeAddress(selected.address))) void windowPort.confirm(windowId, { address: selected.address, origin });
  }, [origin, permissions.data, selected, windowId]);

  if (prepared.error instanceof NoWalletForEcosystemError) {
    const chain = ecosystem === 'solana' ? 'Solana' : 'Ethereum';
    return <main><h1>No wallets to connect</h1><p>You do not have {chain} wallets to connect. Please close this window and visit Settings –&gt; Manage Wallets to create a {chain} wallet</p></main>;
  }
  if (prepared.isError) throw prepared.error;
  if (!selected) return null;
  return <main style={{ padding: 16 }}>
    <header style={{ textAlign: 'center' }}><SiteFaviconImg url={origin} size={64} alt={`Logo for ${origin}`} /><h1>{new URL(origin).hostname}</h1><p>Wants to connect to your wallet</p></header>
    <label>Wallet <select value={selected.address} onChange={(event) => setSelectedAddress(event.currentTarget.value)}>{wallets.map((wallet) => <option value={wallet.address} key={wallet.address}>{wallet.name || wallet.address}</option>)}</select></label>
    <WalletAvatar address={selected.address} size={44} />
    <p>This site will have read-only access to your balances and transaction activity. It cannot access your funds or execute transactions without your approval.</p>
    <footer><button type="button" onClick={() => void windowPort.reject(windowId)}>Cancel</button><button type="button" onClick={() => void windowPort.confirm(windowId, { address: selected.address, origin })}>Connect</button></footer>
  </main>;
}

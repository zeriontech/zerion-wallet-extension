import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import { NavigationTitle } from 'src/ui/components/NavigationTitle';
import { PageColumn } from 'src/ui/components/PageColumn';
import { PageStickyFooter } from 'src/ui/components/PageStickyFooter';
import { PageTop } from 'src/ui/components/PageTop';
import { walletPort, windowPort } from 'src/ui/shared/channels';
import { Button } from 'src/ui/ui-kit/Button';
import { Spacer } from 'src/ui/ui-kit/Spacer';
import { UIText } from 'src/ui/ui-kit/UIText';
import { VStack } from 'src/ui/ui-kit/VStack';

export function WalletChangedView({ onClose }: { onClose: () => void }) {
  return (
    <>
      <NavigationTitle title={null} documentTitle="Wallet Changed" />
      <PageTop />
      <PageColumn>
        <VStack gap={8} style={{ textAlign: 'center', marginBlock: 'auto' }}>
          <UIText kind="headline/h2">Wallet changed</UIText>
          <UIText kind="body/regular" color="var(--neutral-500)">
            This request was opened for a different wallet. Go back to the site and try again.
          </UIText>
        </VStack>
      </PageColumn>
      <PageStickyFooter>
        <Button kind="primary" onClick={onClose}>
          Close
        </Button>
        <Spacer height={24} />
      </PageStickyFooter>
    </>
  );
}

function RequestWalletContent({
  wallet,
  render,
}: {
  wallet: ExternallyOwnedAccount;
  render: (wallet: ExternallyOwnedAccount) => React.ReactNode;
}) {
  const [params] = useSearchParams();
  // Site requests always carry the address. Without it (UI lab) the view
  // stays with the wallet it was opened with.
  const [initialAddress] = useState(wallet.address);
  const address = params.get('address') || initialAddress;

  if (normalizeAddress(wallet.address) !== normalizeAddress(address)) {
    const windowId = params.get('windowId');
    return <WalletChangedView onClose={() => windowId && windowPort.reject(windowId)} />;
  }
  return render(wallet);
}

/**
 * Loads the wallet for a signing request opened by a site. The request belongs
 * to the wallet it was opened for: after a switch to another wallet it can only
 * be closed. The background makes the same check when it signs.
 */
export function RequestWallet({
  render,
}: {
  render: (wallet: ExternallyOwnedAccount) => React.ReactNode;
}) {
  const { data: wallet } = useQuery({
    queryKey: ['wallet/uiGetCurrentWallet'],
    queryFn: () => walletPort.request('uiGetCurrentWallet'),
    useErrorBoundary: true,
  });
  return wallet ? <RequestWalletContent wallet={wallet} render={render} /> : null;
}

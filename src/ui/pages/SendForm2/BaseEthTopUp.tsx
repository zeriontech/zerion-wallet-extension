import React from 'react';
import { getBaseAssetImplementation, type NetworkInfo } from 'src/modules/networks/NetworkInfo';
import { isEthereumAddress } from 'src/shared/isEthereumAddress';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import { isReadonlyAccount } from 'src/shared/types/validators';
import { UIText } from 'src/ui/ui-kit/UIText';
import { VStack } from 'src/ui/ui-kit/VStack';
import type { DepositTarget } from './resolveSendTopUpTarget';

const routes = [
  {
    label: 'Bridge ETH from Arbitrum',
    href: 'https://www.bitpont.com/bridge/arbitrum/eth/base/eth/#bridgeTicket',
  },
  {
    label: 'Swap USDC for ETH on Base',
    href: 'https://www.bitpont.com/swap/base/usdc/eth/#swap-workspace',
  },
];

export function BaseEthTopUp({
  wallet,
  network,
  nativeBalance,
  depositTarget,
}: {
  wallet: ExternallyOwnedAccount;
  network: NetworkInfo | null;
  nativeBalance: string | undefined;
  depositTarget: DepositTarget | null;
}) {
  if (
    depositTarget?.outputChain !== 'base' ||
    depositTarget.outputFungibleId !== 'eth' ||
    network?.id !== depositTarget.outputChain ||
    network.testnet !== false ||
    network.hidden ||
    !network.flags.supportsSending ||
    network.specification.eip155?.chainId !== 8453 ||
    network.baseAsset?.id !== depositTarget.outputFungibleId ||
    !isEthereumAddress(wallet.address) ||
    isReadonlyAccount(wallet)
  ) {
    return null;
  }
  const native = getBaseAssetImplementation(network);
  if (native?.address !== null || native.decimals !== 18) {
    return null;
  }

  // The bridge uses source-chain gas. A local swap needs ETH on Base.
  const hasBaseEth =
    nativeBalance && /^\d+(?:\.\d{1,18})?$/.test(nativeBalance) && /[1-9]/.test(nativeBalance);
  const availableRoutes = hasBaseEth ? routes : routes.slice(0, 1);

  return (
    <details style={{ marginTop: 8, padding: 12 }}>
      <summary style={{ cursor: 'pointer' }}>
        <UIText as="span" kind="body/accent">
          Get ETH on Base with Bitpont
        </UIText>
      </summary>
      <VStack gap={12} style={{ marginTop: 8 }}>
        <UIText kind="small/regular">
          Bitpont opens in a new tab and may charge a fee. Fund only your own wallet. Check the
          amount you’ll receive and the network fees.
          {hasBaseEth ? ' Swapping on Base requires ETH for gas.' : null}
        </UIText>
        {availableRoutes.map(({ label, href }) => (
          <UIText
            key={href}
            as="a"
            kind="small/accent"
            color="var(--primary-500)"
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
          >
            {label}
          </UIText>
        ))}
        <UIText kind="small/regular">
          Once ETH arrives, return to Zerion and review your send again.
        </UIText>
      </VStack>
    </details>
  );
}

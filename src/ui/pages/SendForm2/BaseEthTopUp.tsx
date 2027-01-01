import React from 'react';
import { getBaseAssetImplementation, type NetworkInfo } from 'src/modules/networks/NetworkInfo';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';
import { isEthereumAddress } from 'src/shared/isEthereumAddress';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import { isReadonlyAccount } from 'src/shared/types/validators';
import { UIText } from 'src/ui/ui-kit/UIText';
import { VStack } from 'src/ui/ui-kit/VStack';
import type { DepositTarget } from './resolveSendTopUpTarget';
import type { SendFormState2 } from './types';

const bridgeRoutes = [
  {
    label: 'Bridge ETH from Arbitrum',
    href: 'https://www.bitpont.com/bridge/arbitrum/eth/base/eth/#bridgeTicket',
  },
  {
    label: 'Bridge Solana USDC to Base ETH',
    href: 'https://www.bitpont.com/bridge/solana/usdc/base/eth/#bridgeTicket',
  },
];

const baseSwap = {
  label: 'Swap USDC for ETH on Base',
  href: 'https://www.bitpont.com/swap/base/usdc/eth/#swap-workspace',
};

function isEthQuantity(value: string | undefined): value is string {
  return typeof value === 'string' && (/^\d+$/.test(value) || /^\d+\.\d{1,18}$/.test(value));
}

type BaseEthPosition = {
  chain: Pick<FungiblePosition['chain'], 'id'>;
  fungible: Pick<FungiblePosition['fungible'], 'id' | 'implementations'>;
  amount: Pick<FungiblePosition['amount'], 'quantity' | 'encrypted'>;
};

export function getBaseEthBalance(positions: readonly BaseEthPosition[]): string | undefined {
  // useInputPosition can synthesize a zero when a position is missing.
  // Only an actual, revealed holding is evidence of a balance here.
  const holding = positions.find((p) => p.chain.id === 'base' && p.fungible.id === 'eth');
  const native = holding?.fungible.implementations.base;
  if (
    !holding ||
    holding.amount.encrypted ||
    native?.address !== null ||
    native.decimals !== 18 ||
    !isEthQuantity(holding.amount.quantity)
  ) {
    return undefined;
  }
  return holding.amount.quantity;
}

// useSendTransaction skips preparation on local overdraw, so no server hint
// can arrive. Keep this fallback separate from backend errors and sign controls.
export function resolveLocalBaseEthTarget({
  formState,
  positions,
  exceedsBalance,
  amountEditPending,
}: {
  formState: SendFormState2;
  positions: readonly BaseEthPosition[];
  exceedsBalance: boolean;
  amountEditPending: boolean;
}): { depositTarget: DepositTarget; nativeBalance: string } | null {
  const { inputChain, inputFungibleId, nftId, data, to } = formState;
  if (
    !exceedsBalance ||
    amountEditPending ||
    inputChain !== 'base' ||
    inputFungibleId !== 'eth' ||
    nftId ||
    data ||
    !to ||
    !isEthereumAddress(to) ||
    /^0x0{40}$/.test(to)
  ) {
    return null;
  }
  const nativeBalance = getBaseEthBalance(positions);
  if (nativeBalance === undefined) return null;
  return {
    depositTarget: { outputChain: inputChain, outputFungibleId: inputFungibleId },
    nativeBalance,
  };
}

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
    /^0x0{40}$/.test(wallet.address) ||
    isReadonlyAccount(wallet)
  ) {
    return null;
  }
  const native = getBaseAssetImplementation(network);
  if (native?.address !== null || native.decimals !== 18) {
    return null;
  }

  // The bridge uses source-chain gas. A local swap needs ETH on Base.
  const hasBaseEth = isEthQuantity(nativeBalance) && /[1-9]/.test(nativeBalance);
  const availableRoutes = hasBaseEth ? [...bridgeRoutes, baseSwap] : bridgeRoutes;

  return (
    <details style={{ marginTop: 8, padding: 12 }}>
      <summary style={{ cursor: 'pointer' }}>
        <UIText as="span" kind="body/accent">
          Get ETH on Base with Bitpont
        </UIText>
      </summary>
      <VStack gap={12} style={{ marginTop: 8 }}>
        <UIText kind="small/regular">
          Bitpont opens in a new tab and may charge a fee. Verify your own Base receiving address,
          the minimum ETH you’ll receive and the network fees. For Solana USDC, use a Solana wallet
          with SOL for gas.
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

import BigNumber from 'bignumber.js';
import React from 'react';
import { getBaseAssetImplementation, type NetworkInfo } from 'src/modules/networks/NetworkInfo';
import { isSolanaAddress } from 'src/modules/solana/shared';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import { isReadonlyAccount } from 'src/shared/types/validators';
import { UIText } from 'src/ui/ui-kit/UIText';
import { VStack } from 'src/ui/ui-kit/VStack';
import type { SendFormState2 } from './types';

const MAINNET = '5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d';
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const SYSTEM_PROGRAM = '11111111111111111111111111111111';
const swap = {
  label: 'Swap SOL for USDC on Solana',
  href: 'https://www.bitpont.com/swap/sol/usdc/#swap-workspace',
};
const bridges = [
  {
    label: 'Bridge Binance-Peg USDC to Solana USDC',
    href: 'https://www.bitpont.com/bridge/evm-56/usdc/solana/usdc/#bridgeTicket',
  },
  {
    label: 'Bridge Binance-Peg USDT to Solana USDC',
    href: 'https://www.bitpont.com/bridge/evm-56/usdt/solana/usdc/#bridgeTicket',
  },
];

type Holding = {
  chain: Pick<FungiblePosition['chain'], 'id'>;
  fungible: Pick<FungiblePosition['fungible'], 'id' | 'verified' | 'implementations'>;
  amount: Pick<FungiblePosition['amount'], 'quantity' | 'encrypted'>;
};

function isUsdcAmount(value: string) {
  return /^\d+$/.test(value) || /^\d+\.\d{1,6}$/.test(value);
}

export function SolanaUsdcTopUp({
  wallet,
  sender,
  network,
  formState,
  positions,
}: {
  wallet: ExternallyOwnedAccount;
  sender: string;
  network: NetworkInfo | null;
  formState: SendFormState2;
  positions: readonly Holding[];
}) {
  const { inputChain, inputFungibleId, inputKind, inputAmount, to, nftId, data } = formState;
  if (
    inputChain !== 'solana' ||
    network?.id !== inputChain ||
    network.testnet !== false ||
    network.hidden ||
    !network.flags.supportsSending ||
    network.specification.solana?.genesisHash !== MAINNET ||
    getBaseAssetImplementation(network)?.address !== null ||
    getBaseAssetImplementation(network)?.decimals !== 9 ||
    sender !== wallet.address ||
    !isSolanaAddress(sender) ||
    sender === SYSTEM_PROGRAM ||
    isReadonlyAccount(wallet) ||
    !to ||
    !isSolanaAddress(to) ||
    to === SYSTEM_PROGRAM ||
    to === sender ||
    nftId ||
    data ||
    !inputFungibleId ||
    (inputKind && inputKind !== 'token') ||
    !inputAmount ||
    !isUsdcAmount(inputAmount)
  ) {
    return null;
  }

  // Use the revealed position, never the placeholder zero from useInputPosition.
  const holding = positions.find(
    (p) => p.chain.id === inputChain && p.fungible.id === inputFungibleId,
  );
  const mint = holding?.fungible.implementations.solana;
  if (
    holding?.fungible.verified !== true ||
    mint?.address !== USDC ||
    mint.decimals !== 6 ||
    holding.amount.encrypted ||
    !isUsdcAmount(holding.amount.quantity)
  ) {
    return null;
  }
  const shortfall = new BigNumber(inputAmount).minus(holding.amount.quantity);
  if (!shortfall.gt(0)) return null;

  const sol = positions.find(
    (p) => p.chain.id === inputChain && p.fungible.id === network.baseAsset?.id,
  );
  const canSwap =
    sol &&
    !sol.amount.encrypted &&
    sol.fungible.verified === true &&
    sol.fungible.implementations.solana?.address === null &&
    sol.fungible.implementations.solana.decimals === 9 &&
    (/^\d+$/.test(sol.amount.quantity) || /^\d+\.\d{1,9}$/.test(sol.amount.quantity)) &&
    new BigNumber(sol.amount.quantity).gt(0);
  const routes = canSwap ? [swap, ...bridges] : bridges;
  return (
    <details style={{ marginTop: 8, padding: 12 }}>
      <summary style={{ cursor: 'pointer' }}>
        <UIText as="span" kind="body/accent">
          Get USDC on Solana with Bitpont
        </UIText>
      </summary>
      <VStack gap={12} style={{ marginTop: 8 }}>
        <UIText kind="small/regular">
          You need {shortfall.toFixed()} more USDC. Use your own Solana address. Bitpont opens in a
          new tab and may charge a fee. Check the minimum received and network fees. Bridges start
          on BNB Smart Chain and need BNB for gas.
        </UIText>
        {routes.map(({ label, href }) => (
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
          Keep SOL for fees. Once USDC arrives, return to Zerion and review your send again.
        </UIText>
      </VStack>
    </details>
  );
}

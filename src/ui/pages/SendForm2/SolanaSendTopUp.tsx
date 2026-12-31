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
const USDT = 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB';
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

const solSwaps = [
  {
    mint: USDC,
    label: 'Swap USDC for SOL on Solana',
    href: 'https://www.bitpont.com/swap/usdc/sol/#swap-workspace',
  },
  {
    mint: USDT,
    label: 'Swap USDT for SOL on Solana',
    href: 'https://www.bitpont.com/swap/usdt/sol/#swap-workspace',
  },
];

const solBridges = [
  {
    label: 'Bridge Binance-Peg USDC to SOL',
    href: 'https://www.bitpont.com/bridge/evm-56/usdc/solana/sol/#bridgeTicket',
  },
  {
    label: 'Bridge Binance-Peg USDT to SOL',
    href: 'https://www.bitpont.com/bridge/evm-56/usdt/solana/sol/#bridgeTicket',
  },
];

type Holding = {
  chain: Pick<FungiblePosition['chain'], 'id'>;
  fungible: Pick<FungiblePosition['fungible'], 'id' | 'verified' | 'implementations'>;
  amount: Pick<FungiblePosition['amount'], 'quantity' | 'encrypted'>;
};

function validAmount(value: string, native: boolean) {
  if (typeof value !== 'string') return false;
  if (/^\d+$/.test(value)) return true;
  return native ? /^\d+\.\d{1,9}$/.test(value) : /^\d+\.\d{1,6}$/.test(value);
}

function matches(position: Holding, mint: string | null) {
  const impl = position.fungible.implementations.solana;
  const native = mint === null;
  return (
    position.chain.id === 'solana' &&
    !position.amount.encrypted &&
    position.fungible.verified === true &&
    (position.fungible.id === SYSTEM_PROGRAM) === native &&
    impl?.address === mint &&
    impl.decimals === (native ? 9 : 6) &&
    validAmount(position.amount.quantity, native)
  );
}

export function SolanaSendTopUp({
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
  const native = inputFungibleId === SYSTEM_PROGRAM;
  if (
    inputChain !== 'solana' ||
    network?.id !== inputChain ||
    network.testnet !== false ||
    network.hidden ||
    !network.flags.supportsSending ||
    network.specification.solana?.genesisHash !== MAINNET ||
    network.baseAsset?.id !== SYSTEM_PROGRAM ||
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
    !validAmount(inputAmount, native)
  ) {
    return null;
  }

  // Use the revealed position, never the placeholder zero from useInputPosition.
  const holding = positions.find(
    (p) => p.chain.id === inputChain && p.fungible.id === inputFungibleId,
  );
  if (!holding || !matches(holding, native ? null : USDC)) return null;
  const shortfall = new BigNumber(inputAmount).minus(holding.amount.quantity);
  if (!shortfall.gt(0)) return null;

  // A local swap needs both the exact source token and SOL to pay fees.
  // Never infer that a missing or hidden position is a zero balance.
  const hasFunds = (mint: string | null) =>
    positions.some((p) => matches(p, mint) && new BigNumber(p.amount.quantity).gt(0));
  const routes = native ? [...solBridges] : [...bridges];
  if (hasFunds(null)) {
    if (native) {
      routes.unshift(...solSwaps.filter((route) => hasFunds(route.mint)));
    } else {
      routes.unshift(swap);
    }
  }
  const symbol = native ? 'SOL' : 'USDC';
  return (
    <details style={{ marginTop: 8, padding: 12 }}>
      <summary style={{ cursor: 'pointer' }}>
        <UIText as="span" kind="body/accent">
          Get {symbol} on Solana with Bitpont
        </UIText>
      </summary>
      <VStack gap={12} style={{ marginTop: 8 }}>
        <UIText kind="small/regular">
          You need {shortfall.toFixed()} more {symbol} before fees. Use your own Solana address.
          Bitpont opens in a new tab and may charge a fee of 0.40%. Check the minimum received and
          network fees. To bridge, use a wallet with the source token on BNB Smart Chain and BNB for
          gas. Get a fresh quote before proceeding.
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
          Keep SOL for fees. Once {symbol} arrives, return to Zerion and review your send again.
        </UIText>
      </VStack>
    </details>
  );
}

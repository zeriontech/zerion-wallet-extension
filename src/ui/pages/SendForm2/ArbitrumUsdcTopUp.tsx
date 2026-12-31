import BigNumber from 'bignumber.js';
import React from 'react';
import { getBaseAssetImplementation, type NetworkInfo } from 'src/modules/networks/NetworkInfo';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';
import { isEthereumAddress } from 'src/shared/isEthereumAddress';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import { isReadonlyAccount } from 'src/shared/types/validators';
import { UIText } from 'src/ui/ui-kit/UIText';
import { VStack } from 'src/ui/ui-kit/VStack';
import type { SendFormState2 } from './types';

const USDC = '0xaf88d065e77c8cc2239327c5edb3a432268e5831';
const USDT = '0x55d398326f99059ff775485246999027b3197955';
const BSC = 'binance-smart-chain';
const BNB = '0xb8c77482e45f1f44de1745f52c74426c631bdd52';

type Holding = {
  chain: Pick<FungiblePosition['chain'], 'id'>;
  fungible: Pick<FungiblePosition['fungible'], 'id' | 'verified' | 'implementations'>;
  amount: Pick<FungiblePosition['amount'], 'quantity' | 'encrypted'>;
};

function matchesNetwork(network: NetworkInfo | null, id: string, chainId: number, asset: string) {
  if (
    network?.id !== id ||
    network.specification.eip155?.chainId !== chainId ||
    network.testnet !== false ||
    network.hidden ||
    !network.flags.supportsSending ||
    network.baseAsset?.id !== asset
  )
    return false;
  const native = getBaseAssetImplementation(network);
  return native?.address === null && native.decimals === 18;
}

function isQuantity(value: string, decimals: number) {
  if (typeof value !== 'string') return false;
  if (/^\d+$/.test(value)) return true;
  return decimals === 6 ? /^\d+\.\d{1,6}$/.test(value) : /^\d+\.\d{1,18}$/.test(value);
}

function matchesAsset(p: Holding, chain: string, contract: string | null, decimals: number) {
  const impl = p.fungible.implementations[chain];
  return (
    p.chain.id === chain &&
    !p.amount.encrypted &&
    p.fungible.verified === true &&
    impl?.decimals === decimals &&
    (contract === null ? impl.address === null : impl.address?.toLowerCase() === contract) &&
    isQuantity(p.amount.quantity, decimals)
  );
}

export function ArbitrumUsdcTopUp({
  wallet,
  sender,
  network,
  source,
  formState,
  positions,
}: {
  wallet: ExternallyOwnedAccount;
  sender: string;
  network: NetworkInfo | null;
  source: NetworkInfo | null;
  formState: SendFormState2;
  positions: readonly Holding[];
}) {
  const { inputChain, inputFungibleId, inputKind, inputAmount, to, nftId, data } = formState;
  if (
    inputChain !== 'arbitrum' ||
    !matchesNetwork(network, inputChain, 42161, 'eth') ||
    !matchesNetwork(source, BSC, 56, BNB) ||
    !isEthereumAddress(sender) ||
    /^0x0{40}$/.test(sender) ||
    wallet.address.toLowerCase() !== sender.toLowerCase() ||
    isReadonlyAccount(wallet) ||
    !to ||
    !isEthereumAddress(to) ||
    /^0x0{40}$/.test(to) ||
    to.toLowerCase() === sender.toLowerCase() ||
    !inputFungibleId ||
    nftId ||
    data ||
    (inputKind !== undefined && inputKind !== 'token') ||
    !inputAmount ||
    !isQuantity(inputAmount, 6)
  )
    return null;

  // A missing position can be displayed as zero in the form. Require a real balance here.
  const destination = positions.find(
    (p) => p.chain.id === inputChain && p.fungible.id === inputFungibleId,
  );
  if (!destination || !matchesAsset(destination, inputChain, USDC, 6)) return null;
  const gap = new BigNumber(inputAmount).minus(destination.amount.quantity);
  if (!gap.gt(0)) return null;

  // These are eligibility hints only. Bitpont must quote the amount and source gas.
  const hasSource = (contract: string | null) =>
    positions.some(
      (p) =>
        matchesAsset(p, BSC, contract, 18) &&
        (p.fungible.id === BNB) === (contract === null) &&
        new BigNumber(p.amount.quantity).gt(0),
    );
  if (!hasSource(USDT) || !hasSource(null)) return null;

  return (
    <details style={{ marginTop: 8, padding: 12 }}>
      <summary style={{ cursor: 'pointer' }}>
        <UIText as="span" kind="body/accent">
          Get USDC on Arbitrum with Bitpont
        </UIText>
      </summary>
      <VStack gap={12} style={{ marginTop: 8 }}>
        <UIText kind="small/regular">
          You need {gap.toFixed()} more USDC. Use your own address on Arbitrum One. Bitpont opens in
          a new tab and may charge 0.40%. Get a fresh quote and check the minimum received and
          network fees. Your USDT balance may not cover the shortfall.
        </UIText>
        <UIText
          as="a"
          kind="small/accent"
          color="var(--primary-500)"
          href="https://www.bitpont.com/bridge/evm-56/usdt/arbitrum/usdc/#bridgeTicket"
          target="_blank"
          rel="noopener noreferrer"
          referrerPolicy="no-referrer"
        >
          Bridge Binance-Peg USDT from BNB Smart Chain
        </UIText>
        <UIText kind="small/regular">
          Keep BNB for gas on BNB Smart Chain and ETH for gas on Arbitrum. Once USDC arrives, return
          to Zerion and review your send again.
        </UIText>
      </VStack>
    </details>
  );
}

import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';
import type { ReceiveFungibles } from 'src/modules/zerion-api/requests/asset-get-receive-fungibles';
import { findConfidentialUnderlyingFungibleId } from 'src/ui/features/confidential-balances/confidentialUnderlying';

export const ETH_ID = 'eth';
export const USDC_ID = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48';
export const USDT_ID = '0xdac17f958d2ee523a2206206994597c13d831ec7';

export function deriveDefaultOutput({ inputSupportsTrading, inputChain, inputFungibleId, outputChainId, outputFungibleId, defaultOutputChain, outputBaseAssetId, receiveFungibles, positions }: {
  inputSupportsTrading: boolean;
  inputChain: string;
  inputFungibleId: string;
  outputChainId?: string;
  outputFungibleId?: string;
  defaultOutputChain: string;
  outputBaseAssetId: string | undefined;
  receiveFungibles: ReceiveFungibles | undefined;
  positions: FungiblePosition[];
}): { outputChain: string; outputFungibleId: string | undefined; outputDefaultPending: boolean } {
  const underlying = outputFungibleId == null && (outputChainId == null || outputChainId === inputChain)
    ? findConfidentialUnderlyingFungibleId(positions, inputChain, inputFungibleId) : undefined;
  if (underlying) return { outputChain: inputChain, outputFungibleId: underlying, outputDefaultPending: false };
  const outputDefaultPending = inputSupportsTrading && !receiveFungibles && outputFungibleId == null;
  if (!inputSupportsTrading) return { outputChain: defaultOutputChain, outputFungibleId: ETH_ID, outputDefaultPending };
  if (!receiveFungibles) return { outputChain: defaultOutputChain, outputFungibleId: undefined, outputDefaultPending };
  const available = receiveFungibles ? [...receiveFungibles.popular, ...receiveFungibles.others].map(({ id }) => id) : [];
  const selected = available.find((id) => id !== inputFungibleId)
    ?? [outputBaseAssetId, USDC_ID, USDT_ID].find((id) => id && id !== inputFungibleId)
    ?? USDC_ID;
  return { outputChain: defaultOutputChain, outputFungibleId: selected, outputDefaultPending };
}

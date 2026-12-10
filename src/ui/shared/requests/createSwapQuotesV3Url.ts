import { createUrl } from 'src/shared/createUrl';
import type { SwapFormState } from 'src/shared/types/SwapFormState';

const ZERION_API_URL = 'https://api.zerion.io/';

export function createSwapQuotesV3Url({ address, currency, formState }: { address: string; currency: string; formState: SwapFormState }) {
  const values = { currency, inputChain: formState.inputChain, outputChain: formState.outputChain, from: address,
    to: (formState as SwapFormState & { to?: string }).to, inputFungibleId: formState.inputFungibleId,
    outputFungibleId: formState.outputFungibleId, inputAmount: formState.inputAmount,
    slippage: (formState as SwapFormState & { slippage?: string }).slippage };
  const searchParams = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => { if (value) searchParams.set(key, value); });
  return createUrl({ base: ZERION_API_URL, pathname: '/transaction/stream-swap-quotes/v3', searchParams }).toString();
}

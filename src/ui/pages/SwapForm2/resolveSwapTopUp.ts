import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import type { Quote2 } from 'src/shared/types/Quote';
import type { DepositTarget } from '../SendForm2/resolveSendTopUpTarget';
import type { SwapFormState2 } from './types';

export function resolveSwapTopUp({ quote, formState, inputSymbol, inputNetwork }: {
  quote: Quote2 | null;
  formState: SwapFormState2;
  inputSymbol: string | null | undefined;
  inputNetwork: NetworkInfo | null | undefined;
}): { label: string; depositTarget: DepositTarget | null } | null {
  const code = (quote?.error as { code?: number } | null)?.code;
  if (code !== 1 && code !== 2) return null;
  const fungibleId = code === 1 ? formState.inputFungibleId : inputNetwork?.baseAsset?.id;
  const symbol = code === 1 ? inputSymbol : inputNetwork?.baseAsset?.symbol;
  return {
    label: symbol ? `Top Up ${symbol}` : 'Top Up Your Wallet',
    depositTarget: formState.inputChain && fungibleId ? { outputChain: formState.inputChain, outputFungibleId: fungibleId } : null,
  };
}

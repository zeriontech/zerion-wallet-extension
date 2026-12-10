import type { TransactionPrepareError } from 'src/modules/zerion-api/types/TransactionPrepareError';
import type { SendFormState2 } from './types';

export interface DepositTarget {
  outputFungibleId: string;
  outputChain: string;
}

export function resolveSendTopUpTarget({
  error,
  formState,
  baseAssetId,
}: {
  error: TransactionPrepareError | null;
  formState: Pick<SendFormState2, 'inputChain' | 'inputFungibleId' | 'nftId'>;
  baseAssetId: string | null;
}): DepositTarget | null {
  if (!error || error.hint !== 1 || !formState.inputChain) return null;
  if (error.code === 2 && baseAssetId) {
    return { outputFungibleId: baseAssetId, outputChain: formState.inputChain };
  }
  if (error.code === 1 && !formState.nftId && formState.inputFungibleId) {
    return { outputFungibleId: formState.inputFungibleId, outputChain: formState.inputChain };
  }
  return null;
}

export function depositPathFor(target: DepositTarget | null): string {
  if (!target) return '/deposit';
  return `/deposit/form?${new URLSearchParams({
    outputFungibleId: target.outputFungibleId,
    outputChain: target.outputChain,
  })}`;
}

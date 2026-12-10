import { useMemo } from 'react';
import type { Networks } from 'src/modules/networks/Networks';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';
import type { SwapFormState2 } from './types';

export function useFormPositions({ formState, positions, positionsUpdatedAt }: {
  formState: SwapFormState2; positions: FungiblePosition[]; positionsUpdatedAt: number; networks: Networks;
}) {
  return useMemo(() => ({
    inputPosition: positions.find((item) => item.chain.id === formState.inputChain && item.fungible.id === formState.inputFungibleId) ?? null,
    inputPriceUpdatedAt: positionsUpdatedAt,
    outputPosition: positions.find((item) => item.chain.id === formState.outputChain && item.fungible.id === formState.outputFungibleId) ?? null,
    outputPriceUpdatedAt: positionsUpdatedAt,
  }), [formState, positions, positionsUpdatedAt]);
}

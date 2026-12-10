import { useCallback, useMemo } from 'react';
import type { Networks } from 'src/modules/networks/Networks';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';
import { useSearchParamsObj } from 'src/ui/shared/forms/useSearchParamsObj';
import type { HandleChangeFunction, SwapFormState2 } from './types';

const feeFields = { networkFeeSpeed: undefined, maxPriorityFee: undefined, maxFee: undefined, gasPrice: undefined, gasLimit: undefined };

export function useFormState({ address, positions }: { address: string; positions: FungiblePosition[]; networks: Networks }) {
  const [values, setValues] = useSearchParamsObj<SwapFormState2>();
  const first = positions[0];
  const alternate = positions.find((item) => !first || item.fungible.id !== first.fungible.id || item.chain.id !== first.chain.id);
  const defaults = useMemo<SwapFormState2>(() => ({
    inputChain: first?.chain.id ?? '', inputFungibleId: first?.fungible.id ?? '',
    outputChain: alternate?.chain.id ?? first?.chain.id ?? '', outputFungibleId: alternate?.fungible.id,
  }), [address, first, alternate]);
  const formState = useMemo(() => ({ ...defaults, ...values }), [defaults, values]);
  const handleChange = useCallback<HandleChangeFunction>((key, value) => setValues((state) => ({ ...state, [key]: value })), [setValues]);
  const selectInput = useCallback((inputChain: string, inputFungibleId: string) => setValues((state) => ({ ...state, ...feeFields, inputChain, inputFungibleId, inputAmountIsMax: undefined, ...(state.outputChain === inputChain && state.outputFungibleId === inputFungibleId ? { outputChain: undefined, outputFungibleId: undefined } : {}) })), [setValues]);
  const selectOutput = useCallback((outputChain: string, outputFungibleId: string) => setValues((state) => ({ ...state, ...feeFields, outputChain, outputFungibleId, ...(state.inputChain === outputChain && state.inputFungibleId === outputFungibleId ? { inputChain: undefined, inputFungibleId: undefined, inputAmountIsMax: undefined } : {}) })), [setValues]);
  const reverseTokens = useCallback(() => setValues((state) => ({ ...state, ...feeFields, inputChain: state.outputChain ?? defaults.outputChain, inputFungibleId: state.outputFungibleId ?? defaults.outputFungibleId, outputChain: state.inputChain ?? defaults.inputChain, outputFungibleId: state.inputFungibleId ?? defaults.inputFungibleId, inputAmount: undefined, inputAmountIsMax: undefined, to: state.inputChain === state.outputChain ? undefined : state.to })), [defaults, setValues]);
  return [formState, handleChange, reverseTokens, setValues, false, selectInput, selectOutput] as const;
}

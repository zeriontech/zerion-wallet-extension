import { useCallback, useEffect, useMemo } from 'react';
import { useSearchParamsObj } from 'src/ui/shared/forms/useSearchParamsObj';
import { CLEARED_NETWORK_FEE_OVERRIDES } from 'src/ui/shared/forms/networkFeeConfiguration';
import { usePinDefaultInput } from 'src/ui/shared/forms/usePinDefaultInput';
import type { Networks } from 'src/modules/networks/Networks';
import { getAddressType } from 'src/shared/wallet/classifiers';
import { NetworkId } from 'src/modules/networks/NetworkId';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';
import { createChain } from 'src/modules/networks/Chain';
import { useCurrency } from 'src/modules/currency/useCurrency';
import { useReceiveFungibles } from 'src/modules/zerion-api/hooks/useReceiveFungibles';
import type { HandleChangeFunction, SwapFormState2 } from './types';
import { deriveDefaultOutput, ETH_ID, USDC_ID } from './deriveDefaultOutput';
import {
  dropUnsupportedSwapChains,
  filterSwapPositions,
  getPreferredInputChain,
} from './swapChains';

const SOL_ID = '11111111111111111111111111111111';

function useDefaultFormState({
  inputChainId,
  inputFungibleId,
  outputChainId,
  outputFungibleId,
  address,
  positions,
  networks,
}: {
  inputChainId?: string;
  inputFungibleId?: string;
  outputChainId?: string;
  outputFungibleId?: string;
  address: string;
  positions: FungiblePosition[];
  networks: Networks;
}): { defaults: SwapFormState2; outputDefaultPending: boolean } {
  const matchesOutput = useCallback(
    (chainId: string, fungibleId: string) =>
      Boolean(outputChainId) &&
      Boolean(outputFungibleId) &&
      chainId === outputChainId &&
      fungibleId === outputFungibleId,
    [outputChainId, outputFungibleId],
  );

  const swapPositions = useMemo(
    () => filterSwapPositions(positions, networks),
    [positions, networks],
  );

  const preferredInputChain = useMemo(
    () => getPreferredInputChain({ address, positions: swapPositions, networks, inputChainId }),
    [address, swapPositions, networks, inputChainId],
  );

  const { defaultInputChain, defaultInputFungibleId } = useMemo(() => {
    const sortedByValue = (list: FungiblePosition[]) =>
      [...list].sort((a, b) => (b.amount.value || 0) - (a.amount.value || 0));

    const onPreferredChain = sortedByValue(
      swapPositions.filter((p) => p.chain.id === preferredInputChain && p.amount.value),
    );
    const firstOnPreferred = onPreferredChain.find(
      (p) => !matchesOutput(p.chain.id, p.fungible.id),
    );
    if (firstOnPreferred) {
      return {
        defaultInputChain: preferredInputChain,
        defaultInputFungibleId: firstOnPreferred.fungible.id,
      };
    }

    const acrossChains = sortedByValue(swapPositions.filter((p) => p.amount.value));
    const firstAcrossChains = acrossChains.find((p) => !matchesOutput(p.chain.id, p.fungible.id));
    if (firstAcrossChains) {
      return {
        defaultInputChain: firstAcrossChains.chain.id,
        defaultInputFungibleId: firstAcrossChains.fungible.id,
      };
    }

    const networkConfig = networks.getByNetworkId(createChain(preferredInputChain));
    const nativeOnPreferred =
      networkConfig?.baseAsset?.id || (getAddressType(address) === 'evm' ? ETH_ID : SOL_ID);
    if (!matchesOutput(preferredInputChain, nativeOnPreferred)) {
      return {
        defaultInputChain: preferredInputChain,
        defaultInputFungibleId: nativeOnPreferred,
      };
    }

    const ethereumFallback = matchesOutput(NetworkId.Ethereum, ETH_ID) ? USDC_ID : ETH_ID;
    return {
      defaultInputChain: NetworkId.Ethereum,
      defaultInputFungibleId: ethereumFallback,
    };
  }, [preferredInputChain, swapPositions, networks, address, matchesOutput]);

  const inputSupportsTrading = useMemo(() => {
    const networkConfig = networks.getByNetworkId(createChain(defaultInputChain));
    return Boolean(networkConfig?.flags.supportsTrading);
  }, [defaultInputChain, networks]);

  const defaultOutputChain = useMemo(() => {
    if (inputSupportsTrading) {
      return defaultInputChain;
    }
    return NetworkId.Ethereum;
  }, [defaultInputChain, inputSupportsTrading]);

  const { currency } = useCurrency();
  const { data: receiveFungiblesData } = useReceiveFungibles({
    chain: defaultOutputChain,
    currency,
  });

  const effectiveInputFungibleId = inputFungibleId ?? defaultInputFungibleId;

  const {
    outputChain: resolvedOutputChain,
    outputFungibleId: defaultOutputFungibleId,
    outputDefaultPending,
  } = useMemo(
    () =>
      deriveDefaultOutput({
        inputSupportsTrading,
        inputChain: inputChainId ?? defaultInputChain,
        inputFungibleId: effectiveInputFungibleId,
        outputChainId,
        outputFungibleId,
        defaultOutputChain,
        outputBaseAssetId: networks.getByNetworkId(createChain(defaultOutputChain))?.baseAsset?.id,
        receiveFungibles: receiveFungiblesData?.data,
        positions,
      }),
    [
      inputSupportsTrading,
      inputChainId,
      defaultInputChain,
      effectiveInputFungibleId,
      outputChainId,
      outputFungibleId,
      defaultOutputChain,
      networks,
      receiveFungiblesData,
      positions,
    ],
  );

  const defaults = useMemo<SwapFormState2>(() => {
    return {
      inputChain: defaultInputChain,
      inputFungibleId: defaultInputFungibleId,
      outputChain: resolvedOutputChain,
      outputFungibleId: defaultOutputFungibleId,
    };
  }, [defaultInputChain, defaultInputFungibleId, resolvedOutputChain, defaultOutputFungibleId]);

  return useMemo(() => ({ defaults, outputDefaultPending }), [defaults, outputDefaultPending]);
}

export function useFormState({
  address,
  positions,
  networks,
}: {
  address: string;
  positions: FungiblePosition[];
  networks: Networks;
}) {
  const [userFormState, setUserFormStateRaw] = useSearchParamsObj<SwapFormState2>();

  const setUserFormState = useCallback(
    (setStateAction: (state: Partial<SwapFormState2>) => Partial<SwapFormState2>) => {
      setUserFormStateRaw((state) => dropUnsupportedSwapChains(setStateAction(state), networks));
    },
    [networks, setUserFormStateRaw],
  );

  // The URL (including a restored session route) and the last-used chain can
  // carry a network that has since been removed from the backend. Drop that
  // state so the defaults below take over instead of the form querying the
  // dead chain (quotes, gas prices) forever.
  const sanitizedUserFormState = useMemo(
    () => dropUnsupportedSwapChains(userFormState, networks),
    [userFormState, networks],
  );

  useEffect(() => {
    if (sanitizedUserFormState !== userFormState) {
      setUserFormStateRaw(() => sanitizedUserFormState);
    }
  }, [sanitizedUserFormState, userFormState, setUserFormStateRaw]);

  const { defaults: defaultFormState, outputDefaultPending } = useDefaultFormState({
    address,
    positions,
    networks,
    inputChainId: sanitizedUserFormState.inputChain,
    inputFungibleId: sanitizedUserFormState.inputFungibleId,
    outputChainId: sanitizedUserFormState.outputChain,
    outputFungibleId: sanitizedUserFormState.outputFungibleId,
  });

  const formState = useMemo(() => {
    return {
      ...defaultFormState,
      ...sanitizedUserFormState,
    };
  }, [defaultFormState, sanitizedUserFormState]);

  usePinDefaultInput({
    userFormState: sanitizedUserFormState,
    defaultFormState,
    setUserFormState,
  });

  const handleChange = useCallback<HandleChangeFunction>(
    (key, value) => setUserFormState((state) => ({ ...state, [key]: value })),
    [setUserFormState],
  );

  const selectInput = useCallback(
    (chainId: string, fungibleId: string) => {
      setUserFormState((state) => {
        const collidesWithOutput =
          state.outputChain === chainId && state.outputFungibleId === fungibleId;
        return {
          ...state,
          ...CLEARED_NETWORK_FEE_OVERRIDES,
          inputChain: chainId,
          inputFungibleId: fungibleId,
          inputAmountIsMax: undefined,
          ...(collidesWithOutput ? { outputChain: undefined, outputFungibleId: undefined } : null),
        };
      });
    },
    [setUserFormState],
  );

  const selectOutput = useCallback(
    (chainId: string, fungibleId: string) => {
      setUserFormState((state) => {
        const collidesWithInput =
          state.inputChain === chainId && state.inputFungibleId === fungibleId;
        return {
          ...state,
          ...CLEARED_NETWORK_FEE_OVERRIDES,
          outputChain: chainId,
          outputFungibleId: fungibleId,
          ...(collidesWithInput ? { inputChain: undefined, inputFungibleId: undefined } : null),
          ...(collidesWithInput ? { inputAmountIsMax: undefined } : null),
        };
      });
    },
    [setUserFormState],
  );

  const reverseTokens = useCallback(() => {
    setUserFormState((state) => {
      const newInputChain = state.outputChain || defaultFormState.outputChain;
      const newOutputChain = state.inputChain || defaultFormState.inputChain;
      const isSameChain = newInputChain === newOutputChain;
      return {
        ...state,
        ...CLEARED_NETWORK_FEE_OVERRIDES,
        inputChain: newInputChain,
        outputChain: newOutputChain,
        inputFungibleId: state.outputFungibleId || defaultFormState.outputFungibleId,
        outputFungibleId: state.inputFungibleId || defaultFormState.inputFungibleId,
        inputAmount: undefined,
        inputAmountIsMax: undefined,
        outputAmount: undefined,
        ...(isSameChain ? { to: undefined } : null),
      };
    });
  }, [defaultFormState, setUserFormState]);

  return [
    formState,
    handleChange,
    reverseTokens,
    setUserFormState,
    outputDefaultPending,
    selectInput,
    selectOutput,
  ] as const;
}

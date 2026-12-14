import { useMutation, useQuery } from '@tanstack/react-query';
import { useStore } from 'src/shared/store/useStore';
import BigNumber from 'bignumber.js';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigationType } from 'react-router';
import { useLocation, useSearchParams } from 'react-router-dom';
import { INTERNAL_ORIGIN } from 'src/background/constants';
import {
  createApproveAddressAction,
  createBridgeAddressAction,
  createTradeAddressAction,
} from 'src/modules/ethereum/transactions/addressAction/addressActionMain';
import type { AnyAddressAction } from 'src/modules/ethereum/transactions/addressAction/addressActionMain';
import { useCurrency } from 'src/modules/currency/useCurrency';
import { useAssetListFungibles } from 'src/modules/zerion-api/hooks/useAssetListFungibles';
import { useHttpClientSource } from 'src/modules/zerion-api/hooks/useHttpClientSource';
import { useWalletSimplePositions } from 'src/modules/zerion-api/hooks/useWalletSimplePositions';
import { usePositionsRefetchInterval } from 'src/ui/transactions/usePositionsRefetchInterval';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';
import { invariant } from 'src/shared/invariant';
import { isReadonlyAccount, isDeviceAccount } from 'src/shared/types/validators';
import { isNumeric } from 'src/shared/isNumeric';
import type { CustomConfiguration } from 'src/shared/types/TransactionConfiguration';
import type { MultichainTransaction } from 'src/shared/types/MultichainTransaction';
import { isExecutableQuote, isIntentQuote, toMultichainTransaction } from 'src/shared/types/Quote';
import { toIncomingTransaction } from 'src/shared/types/Quote';
import { canSignIntent } from 'src/shared/wallet/canSignIntent';
import { useWalletGroups } from 'src/ui/shared/requests/useWalletGroups';
import { buildExpectedIntentSigning } from 'src/ui/shared/forms/trading/intentTypedData';
import { getAddressType } from 'src/shared/wallet/classifiers';
import type { Quote2 } from 'src/shared/types/Quote';
import { equal } from 'src/modules/fast-deep-equal';
import {
  signUntilFirstBroadcast,
  QueueAbortError,
  QuoteExpiredError,
  type SignStep,
  type ToasterView,
} from 'src/ui/components/TransactionSigner';
import { ErrorMessage } from 'src/ui/shared/error-display/ErrorMessage';
import { getError } from 'src/shared/errors/getErrorBase';
import { getHardwareError } from '@zeriontech/hardware-wallet-connection';
import { useGlobalPreferences, usePreferences } from 'src/ui/features/preferences/usePreferences';
import { devMenuStore } from 'src/ui/features/dev-menu/store';
import { walletPort } from 'src/ui/shared/channels';
import { useEvent } from 'src/ui/shared/useEvent';
import { emitter } from 'src/ui/shared/events';
import { toNetworkFeeAnalyticsLevel } from 'src/shared/types/network-fee-events';
import { useAddressParams } from 'src/ui/shared/user-address/useAddressParams';
import { useNetworks } from 'src/modules/networks/useNetworks';
import type { Networks } from 'src/modules/networks/Networks';
import { createChain } from 'src/modules/networks/Chain';
import { PageColumn } from 'src/ui/components/PageColumn/PageColumn';
import { PageTop } from 'src/ui/components/PageTop/PageTop';
import { NavigationTitle } from 'src/ui/components/NavigationTitle/NavigationTitle';
import { UnstyledLink } from 'src/ui/ui-kit/UnstyledLink/UnstyledLink';
import { WalletAvatar } from 'src/ui/components/WalletAvatar';
import { Button } from 'src/ui/ui-kit/Button';
import SettingsIcon from 'jsx:src/ui/assets/settings-sliders.svg';
import { HStack } from 'src/ui/ui-kit/HStack/HStack';
import { VStack } from 'src/ui/ui-kit/VStack';
import { useDialog2 } from 'src/ui/ui-kit/ModalDialogs/Dialog2';
import { useBackgroundKind } from 'src/ui/components/Background';
import { PageBottom } from 'src/ui/components/PageBottom';
import { Spacer } from 'src/ui/ui-kit/Spacer';
import { useGasPrices } from 'src/ui/shared/requests/useGasPrices';
import { getTrackedSwapAsset } from 'src/ui/shared/requests/getTrackedSwapAsset';
import { NetworkId } from 'src/modules/networks/NetworkId';
import { getSlippageOptions } from 'src/ui/shared/forms/trading/getSlippageOptions';
import {
  CLEARED_NETWORK_FEE_OVERRIDES,
  fromConfiguration,
  toConfiguration,
} from 'src/ui/shared/forms/networkFeeConfiguration';
import { useNetworkFeePreference } from 'src/ui/shared/useNetworkFeePreference';
import type { PopoverToastHandle } from '../Settings/PopoverToast';
import { PopoverToast } from '../Settings/PopoverToast';
import {
  EMPTY_QUOTE_PRICE_MEMO,
  nextQuotePriceMemo,
  selectEffectivePrice,
  selectSwapFormFiat,
  type QuotePriceMemo,
} from './shared/quotePrice';
import { applyTransactionConfiguration } from './applyTransactionConfiguration';
import { getBridgeReceiverAddress } from './shared/getBridgeReceiverAddress';
import { getQuoteApplication } from './shared/getQuoteApplication';
import {
  getBaseFee,
  getConfigurationEffectiveGasPrice,
  getNetworkFeeRatioForConfiguration,
  scaleNetworkFee,
} from 'src/ui/components/NetworkFeeDialog2/getNetworkFeeForSpeed';
import { getFeeProvenance } from 'src/modules/ethereum/transactions/gasPrices/provenance';
import { useSwapQuote } from './useSwapQuote';
import { isSwapChainSupported } from './swapChains';
import { useFormState } from './useFormState';
import { useFormPositions } from './useFormPositions';
import { MiddleLine, ReverseButton } from './ReverseButton';
import { InputPosition } from './InputPosition';
import { OutputPosition } from './OutputPosition';
import { QuoteDetails } from './QuoteDetails';
import { ReceiverAddressSelector } from './ReceiverAddressSelector';
import { TransactionWarning, UnverifiedWarning } from 'src/ui/components/PreSignWarning';
import { resolveTransactionWarning } from './TransactionWarning';
import { UKDisclaimer } from './UKDisclaimer';
import { USDisclaimer } from './USDisclaimer';
import { SwapButton, type SimulationResult } from './SwapButton';
import { buildSimulationTransactions } from './SwapButton/buildSimulationTransactions';
import { isSimulationCurrent, type SimulationSnapshot } from './SwapButton/simulationSnapshot';
import { TopUpWalletCTA } from './TopUpWalletCTA';
import { resolveSwapTopUp } from './resolveSwapTopUp';
import { ReadonlySignButton } from 'src/ui/components/HoldToSignButton';
import { PriceImpactWarning } from './PriceImpactWarning';
import { SwapOnboardingDialog } from './SwapOnboardingDialog/SwapOnboardingDialog';
import {
  clearSwapOnboardingDevForceShow,
  swapOnboardingDevForceShowStore,
} from 'src/ui/features/dev-menu/swapOnboardingDevForceShowStore';
import { SwapFormError, SwapFormSkeleton } from './SwapFormSkeleton';
import { getCrossEcosystemState } from './shared/getCrossEcosystemState';
import { getZamaSwapKind } from './shared/zamaSwapKind';
import { getStepAddressActions } from './shared/getStepAddressActions';
import { SwapSettingsDialog } from './SwapSettingsDialog';
import type { SwapFormState2 } from './types';
import * as styles from './styles.module.css';

/**
 * Clears transient per-swap inputs after a successful broadcast: the amount,
 * receiver, nonce, slippage, and all network-fee overrides. The token/chain
 * selection is preserved so the user can immediately start another swap.
 */
function resetAfterBroadcast(state: Partial<SwapFormState2>): Partial<SwapFormState2> {
  return {
    ...state,
    ...CLEARED_NETWORK_FEE_OVERRIDES,
    inputAmount: '',
    inputAmountIsMax: undefined,
    to: undefined,
    nonce: undefined,
    slippage: undefined,
  };
}

const SWAP_FORM_SEARCH_PARAM_KEYS: (keyof SwapFormState2)[] = [
  'inputChain',
  'inputFungibleId',
  'inputAmount',
  'inputKind',
  'inputAmountIsMax',
  'outputChain',
  'outputFungibleId',
  'to',
  'slippage',
  'nonce',
];

function SwapFormComponent({
  address,
  positions,
  positionsUpdatedAt,
  networks,
}: {
  address: string;
  positions: FungiblePosition[];
  positionsUpdatedAt: number;
  networks: Networks;
}) {
  const [
    formState,
    setFormState,
    reverseTokens,
    setUserFormState,
    outputDefaultPending,
    selectInput,
    selectOutput,
  ] = useFormState({
    address,
    positions,
    networks,
  });

  const { savedNetworkFee, saveNetworkFee } = useNetworkFeePreference(formState.inputChain || null);
  const configuration = useMemo(
    () => toConfiguration(formState, savedNetworkFee),
    [formState, savedNetworkFee],
  );
  const handleConfigurationChange = useEvent((value: CustomConfiguration) => {
    const previousSpeed = configuration.networkFee.speed;
    const nextSpeed = value.networkFee.speed;
    if (!equal(value.networkFee, configuration.networkFee)) {
      if (formState.inputChain && nextSpeed !== previousSpeed) {
        emitter.emit('networkFeeLevelChanged', {
          level: toNetworkFeeAnalyticsLevel(nextSpeed),
          chain: formState.inputChain,
          flow: 'swap',
        });
      }
      saveNetworkFee(value.networkFee);
    }
    const partial = fromConfiguration(value);
    setUserFormState((state) => ({ ...state, ...partial }));
  });

  const { inputPosition, inputPriceUpdatedAt, outputPosition, outputPriceUpdatedAt } =
    useFormPositions({
      formState,
      positions,
      positionsUpdatedAt,
      networks,
    });

  const inputNetworkConfig = useMemo(
    () =>
      formState.inputChain
        ? (networks.getByNetworkId(createChain(formState.inputChain)) ?? null)
        : null,
    [networks, formState.inputChain],
  );
  const outputNetworkConfig = useMemo(
    () =>
      formState.outputChain
        ? (networks.getByNetworkId(createChain(formState.outputChain)) ?? null)
        : null,
    [networks, formState.outputChain],
  );

  const { isCrossEcosystem, receiverEcosystemMismatch, outputEcosystem } = useMemo(
    () =>
      getCrossEcosystemState({
        inputNetwork: inputNetworkConfig,
        outputNetwork: outputNetworkConfig,
        to: formState.to,
      }),
    [inputNetworkConfig, outputNetworkConfig, formState.to],
  );

  // Clear receiver fields when the form transitions out of cross-ecosystem
  // (the address is no longer required) or when the output ecosystem itself
  // changes (an address from one ecosystem can never be valid for another).
  useEffect(() => {
    if (!formState.to) return;
    setUserFormState((state) => ({ ...state, to: undefined }));
    // Intentionally keyed only on the ecosystem-relevant signals — chain-
    // within-ecosystem switches must not clear the user's input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outputEcosystem, isCrossEcosystem]);

  const { data: wallet } = useQuery({
    queryKey: ['wallet/uiGetCurrentWallet'],
    queryFn: () => walletPort.request('uiGetCurrentWallet'),
    useErrorBoundary: true,
  });

  const { data: walletGroups } = useWalletGroups();
  const allowIntents = canSignIntent({
    walletGroups,
    from: address,
    ecosystem: getAddressType(address),
  });

  const { quote, quotesQuery, setUserQuoteId, resolvedInputAmount } = useSwapQuote({
    address,
    formState,
    inputPosition,
    outputPosition,
    isCrossEcosystem,
    outputEcosystem,
    allowIntents,
  });

  // Single shared gas-prices fetch for the input chain. Powers the local fee
  // scaling (displayed fee + applied transactions) — gas changes never refetch
  // the quote. Polled so the displayed fee tracks the current base fee.
  const inputChainForGas = useMemo(
    () => (formState.inputChain ? createChain(formState.inputChain) : null),
    [formState.inputChain],
  );
  const { data: gasPrices } = useGasPrices(inputChainForGas, {
    refetchInterval: 20000,
    keepPreviousData: true,
  });

  // Auto-revert to token mode when the input token has no price.
  useEffect(() => {
    if (
      formState.inputKind === 'currency' &&
      inputPosition &&
      inputPosition.fungible.meta.price == null
    ) {
      setUserFormState((state) => ({
        ...state,
        inputKind: 'token',
        inputAmount: '',
        inputAmountIsMax: undefined,
      }));
    }
  }, [formState.inputKind, inputPosition, setUserFormState]);

  const { currency } = useCurrency();
  const inputKey = {
    chainId: formState.inputChain,
    fungibleId: formState.inputFungibleId,
    currency,
  };
  const outputKey = {
    chainId: formState.outputChain,
    fungibleId: formState.outputFungibleId ?? '',
    currency,
  };

  const [quotePrices, setQuotePrices] = useState<{ quote: Quote2 | null; memo: QuotePriceMemo }>({
    quote: null,
    memo: EMPTY_QUOTE_PRICE_MEMO,
  });
  if (quote && quote !== quotePrices.quote) {
    setQuotePrices({
      quote,
      memo: nextQuotePriceMemo(quotePrices.memo, {
        quote,
        input: inputKey,
        output: outputKey,
        currency,
        now: Date.now(),
      }),
    });
  }

  const { payFiat, receiveFiat, priceImpact } = selectSwapFormFiat({
    quote,
    resolvedInputAmount: resolvedInputAmount || null,
    inputPrice: selectEffectivePrice(quotePrices.memo.input, inputKey, {
      price: inputPosition?.fungible.meta.price ?? null,
      updatedAt: inputPriceUpdatedAt,
    }),
    outputPrice: selectEffectivePrice(quotePrices.memo.output, outputKey, {
      price: outputPosition?.fungible.meta.price ?? null,
      updatedAt: outputPriceUpdatedAt,
    }),
  });

  // "Price unknown" should be derived purely from the input position so it
  // doesn't flicker as quotes refetch in the background.
  const inputPriceUnknown =
    Boolean(formState.inputAmount) &&
    Number(formState.inputAmount) > 0 &&
    inputPosition != null &&
    inputPosition.fungible.meta.price == null;

  // Keep showing warnings while a refetch is in flight as long as we still
  // have a previous quote — otherwise warnings flicker every ~20s.
  const quoteSettled = quotesQuery.done || quote != null;

  const showPriceImpactCallout =
    inputPriceUnknown ||
    (quoteSettled &&
      (priceImpact?.kind === 'n/a' ||
        (priceImpact?.kind === 'loss' && priceImpact.level === 'high')));

  const showPriceImpactWarning =
    quoteSettled &&
    priceImpact?.kind === 'loss' &&
    (priceImpact.level === 'medium' || priceImpact.level === 'high');

  const priceImpactNeedsConfirmation =
    inputPriceUnknown || priceImpact?.kind === 'n/a' || showPriceImpactWarning;

  const isCrossChain = formState.inputChain !== formState.outputChain;

  const topUp = resolveSwapTopUp({
    quote,
    formState,
    inputSymbol: inputPosition?.fungible.symbol,
    inputNetwork: inputNetworkConfig,
  });

  const trackTransactionFormed = useEvent(() => {
    if (!quote) return;
    walletPort.request('trackUiEvent', {
      name: 'transactionFormed',
      data: {
        formState,
        quote,
        inputTokenAmount: resolvedInputAmount,
        inputAsset: getTrackedSwapAsset(
          inputPosition?.fungible,
          formState.inputFungibleId,
          formState.inputChain,
          currency,
        ),
        outputAsset: getTrackedSwapAsset(
          outputPosition?.fungible,
          formState.outputFungibleId,
          formState.outputChain,
          currency,
        ),
        scope: isCrossChain ? 'Bridge' : 'Swap',
        warningWasShown: Boolean(showPriceImpactCallout),
        outputAmountColor: showPriceImpactWarning ? 'red' : 'grey',
        enoughBalance:
          inputPosition && resolvedInputAmount
            ? new BigNumber(inputPosition.amount.quantity).gte(new BigNumber(resolvedInputAmount))
            : false,
        slippagePercent: formState.inputChain
          ? getSlippageOptions({
              chain: createChain(formState.inputChain),
              userSlippage:
                formState.slippage && formState.slippage !== 'auto'
                  ? Number(formState.slippage)
                  : null,
            }).slippagePercent
          : undefined,
      },
    });
  });

  useEffect(() => {
    if (quote && quotesQuery.done && !quotesQuery.isLoading) {
      trackTransactionFormed();
    }
  }, [quote, quotesQuery.done, quotesQuery.isLoading, trackTransactionFormed]);

  const settingsDialog = useDialog2();

  const { preferences, setPreferences } = usePreferences();
  const { globalPreferences } = useGlobalPreferences();
  const devForceShowOnboarding = useStore(swapOnboardingDevForceShowStore);
  const { readonlyWallOverride } = useStore(devMenuStore);
  const readonlyWallDisabled = readonlyWallOverride === 'disabled';
  const showSwapOnboarding =
    devForceShowOnboarding || preferences?.crossChainSwapOnboardingShown !== true;
  const closeSwapOnboarding = useEvent(() => {
    if (devForceShowOnboarding) {
      // Dev-triggered open: just close locally, don't write the flag.
      clearSwapOnboardingDevForceShow();
      return;
    }
    setPreferences({ crossChainSwapOnboardingShown: true });
  });

  const { data: inputFungibleUsdInfo } = useAssetListFungibles({
    fungibleIds: [formState.inputFungibleId],
    currency: 'usd',
  });

  // The approve (if any) and swap to simulate/sign, with the local fee
  // override applied. A new array means the simulation inputs changed.
  const simulationTransactions = useMemo(
    () => buildSimulationTransactions(quote, configuration, gasPrices ?? null),
    [quote, configuration, gasPrices],
  );

  const [simulation, setSimulation] = useState<SimulationSnapshot | null>(null);
  const simulationIsCurrent = isSimulationCurrent(simulation, {
    quote,
    transactions: simulationTransactions,
  });
  const simulationResult = simulation && simulationIsCurrent ? simulation.result : null;

  useEffect(() => {
    setSimulation(null);
  }, [
    formState.inputAmount,
    formState.inputFungibleId,
    formState.outputFungibleId,
    formState.inputChain,
    formState.outputChain,
    // Any replacement of the selected quote resets the check: the 20s refetch,
    // a refetch after QuoteExpiredError, or a provider switch. `mergeResponse`
    // builds new quote objects on every refetch, so this fires even when the
    // provider returns an identical quote.
    quote,
  ]);

  const httpSource = useHttpClientSource();
  const receiverAddress =
    formState.to && formState.to.toLowerCase() !== address.toLowerCase() ? formState.to : null;
  const { data: receiverPositionsData } = useWalletSimplePositions(
    { address: receiverAddress ?? address, currency },
    { source: httpSource },
    { enabled: receiverAddress != null, keepPreviousData: true },
  );
  const receivePositions = useMemo(
    () =>
      receiverAddress
        ? (receiverPositionsData?.data ?? []).filter((position) => !position.amount.encrypted)
        : positions,
    [receiverAddress, receiverPositionsData, positions],
  );

  const { mutate: handleSignTransaction, ...signMutation } = useMutation({
    mutationFn: async (snapshot: SimulationSnapshot) => {
      invariant(quote, 'Quote must exist to sign');
      invariant(quote === snapshot.quote, 'Cannot sign a quote that was not simulated');
      invariant(
        simulationTransactions === snapshot.transactions,
        'Cannot sign transactions that were not simulated',
      );
      const result = snapshot.result;
      invariant(wallet, 'Wallet must be loaded to sign');
      invariant(inputPosition, 'inputPosition must be defined');
      invariant(outputPosition, 'outputPosition must be defined');
      invariant(formState.inputAmount, 'inputAmount must be set');
      invariant(resolvedInputAmount, 'resolvedInputAmount must be set');
      invariant(isExecutableQuote(quote), 'Quote must be executable');
      const intentQuote = isIntentQuote(quote);

      const inputNetwork = networks.getByNetworkId(createChain(formState.inputChain));
      invariant(inputNetwork, 'inputNetwork must be defined');
      const outputNetwork = networks.getByNetworkId(createChain(formState.outputChain));
      invariant(outputNetwork, 'outputNetwork must be defined');

      const isCrossChain = formState.inputChain !== formState.outputChain;
      const interpretationAction = result?.data?.action ?? null;

      // Apply the local network-fee override to the transactions we sign. Only
      // the transactions change; networkFee/outputAmount/etc. stay as quoted.
      const configuredQuote = applyTransactionConfiguration(
        quote,
        configuration,
        gasPrices ?? null,
      );
      const baseFee = getBaseFee(gasPrices ?? null);
      const feeRatio = getNetworkFeeRatioForConfiguration(
        quote,
        configuration.networkFee,
        gasPrices ?? null,
        baseFee,
      );
      const displayedNetworkFee = quote.networkFee
        ? scaleNetworkFee(quote.networkFee, feeRatio)
        : null;
      const feeValueCommon = displayedNetworkFee?.amount?.quantity ?? null;
      const networkFeeUsd = displayedNetworkFee?.amount?.usdValue ?? null;
      const feeGasPriceWei = getConfigurationEffectiveGasPrice(
        configuration.networkFee,
        gasPrices ?? null,
        baseFee,
      );
      const feeSpeed = configuration.networkFee.speed;
      const feeProvenance = getFeeProvenance(gasPrices ?? null, feeSpeed);

      // Quote-derived EVM txs come back with a backend-assigned nonce that's
      // stale once another queue is in flight. Strip it from every step so
      // prepareNonce recomputes against the freshest local+RPC state at sign
      // time. Exception: a user-entered nonce in form state overrides the
      // first step only.
      const userNonce =
        formState.nonce != null && isNumeric(formState.nonce) ? parseInt(formState.nonce) : null;
      const withNonce = (tx: MultichainTransaction, nonce: number): MultichainTransaction =>
        tx.evm ? { evm: { ...tx.evm, nonce } } : tx;
      const withoutNonce = (tx: MultichainTransaction): MultichainTransaction =>
        tx.evm
          ? (() => {
              const { nonce: _omit, ...rest } = tx.evm;
              return { evm: rest as typeof tx.evm };
            })()
          : tx;

      const inputUsdPrice = inputFungibleUsdInfo?.data?.at(0)?.meta.price ?? null;
      const inputAmountBn = new BigNumber(resolvedInputAmount);
      const value =
        inputPosition.fungible.meta.price != null
          ? inputAmountBn.multipliedBy(inputPosition.fungible.meta.price).toNumber()
          : null;
      const usdValue =
        inputUsdPrice != null ? inputAmountBn.multipliedBy(inputUsdPrice).toNumber() : null;
      const spendAmount = {
        currency,
        quantity: resolvedInputAmount,
        value,
        usdValue,
      };

      const steps: SignStep[] = [];

      // Explorer for the swap itself: prefer the provider's own explorer
      // (a bridge tracker that follows both legs) over the input chain's.
      const swapExplorerUrlTemplate =
        quote.contractMetadata.explorer?.txUrl ?? inputNetwork.explorer?.txUrl ?? null;
      const approveToasterView: ToasterView = {
        kind: 'approve',
        explorerUrlTemplate: inputNetwork.explorer?.txUrl ?? null,
        token: {
          symbol: inputPosition.fungible.symbol,
          iconUrl: inputPosition.fungible.iconUrl,
        },
        chain: { iconUrl: inputNetwork.iconUrl ?? null },
      };
      const swapToasterView: ToasterView = {
        kind: isCrossChain ? 'bridge' : 'swap',
        explorerUrlTemplate: swapExplorerUrlTemplate,
        sent: {
          symbol: inputPosition.fungible.symbol,
          iconUrl: inputPosition.fungible.iconUrl,
        },
        received: {
          symbol: outputPosition.fungible.symbol,
          iconUrl: outputPosition.fungible.iconUrl,
        },
        receivedChain: { iconUrl: outputNetwork.iconUrl ?? null },
      };

      const approveTx = configuredQuote.transactionApprove ?? null;
      invariant(
        !approveTx || approveTx.evm,
        'Approve transaction must be EVM (Solana has no allowance step)',
      );
      const fallbackApproveAction = approveTx?.evm
        ? createApproveAddressAction({
            transaction: toIncomingTransaction(approveTx.evm),
            hash: null,
            explorerUrl: null,
            fungible: inputPosition.fungible,
            amount: spendAmount,
            network: inputNetwork,
          })
        : null;
      const swapTx = intentQuote ? null : configuredQuote.transactionSwap;
      invariant(intentQuote || swapTx, 'Configured quote must have a swap transaction');
      const swapMultichain = swapTx ? toMultichainTransaction(swapTx) : null;
      const application = getQuoteApplication({
        contractMetadata: quote.contractMetadata,
        contractAddress: swapTx?.evm?.to,
      });
      const fallbackSwapAction = isCrossChain
        ? createBridgeAddressAction({
            address,
            transaction: swapMultichain,
            hash: null,
            explorerUrl: null,
            spendFungible: inputPosition.fungible,
            spendAmount,
            receiveFungible: outputPosition.fungible,
            receiveAmount: quote.outputAmount,
            inputNetwork,
            outputNetwork,
            receiverAddress: getBridgeReceiverAddress({ address, to: formState.to }),
            application,
          })
        : createTradeAddressAction({
            address,
            transaction: swapMultichain,
            hash: null,
            explorerUrl: null,
            spendFungible: inputPosition.fungible,
            spendAmount,
            receiveFungible: outputPosition.fungible,
            receiveAmount: quote.outputAmount,
            network: inputNetwork,
            rate: quote.rate,
            application,
            type:
              getZamaSwapKind({
                inputChain: formState.inputChain,
                inputFungibleId: inputPosition.fungible.id,
                inputAddress:
                  inputPosition.fungible.implementations[formState.inputChain]?.address ?? null,
                outputChain: formState.outputChain,
                outputFungibleId: outputPosition.fungible.id,
                outputAddress:
                  outputPosition.fungible.implementations[formState.outputChain]?.address ?? null,
              }) ?? 'trade',
          });

      const stepAddressActions = getStepAddressActions<AnyAddressAction>({
        interpretationAction,
        fallbackApproveAction,
        fallbackSwapAction,
      });

      if (approveTx) {
        const approveMultichain = toMultichainTransaction(approveTx);
        steps.push({
          kind: 'send',
          params: {
            transaction:
              userNonce != null
                ? withNonce(approveMultichain, userNonce)
                : withoutNonce(approveMultichain),
            chain: formState.inputChain,
            initiator: INTERNAL_ORIGIN,
            clientScope: 'Swap',
            actionType: 'Approve',
            feeValueCommon,
            feeSpeed,
            feeGasPriceWei,
            networkFeeUsd,
            feeBlock: feeProvenance?.block ?? null,
            feeSource: feeProvenance?.source ?? null,
            feeFormulaVersion: feeProvenance?.formulaVersion ?? null,
            addressAction: stepAddressActions.approve,
            warningWasShown: Boolean(showPriceImpactCallout),
            outputAmountColor: showPriceImpactWarning ? 'red' : 'grey',
            orderReport:
              quote.quoteId && !intentQuote
                ? { quoteId: quote.quoteId, role: 'approve' }
                : undefined,
          },
          toaster: {
            ...(isDeviceAccount(wallet) || formState.inputChain === NetworkId.Ethereum
              ? approveToasterView
              : swapToasterView),
            // An approval is a plain transaction on the input chain — the
            // provider's explorer wouldn't know its hash.
            explorerUrlTemplate: inputNetwork.explorer?.txUrl ?? null,
          },
        });
      }

      const swapContext = {
        chain: formState.inputChain,
        initiator: INTERNAL_ORIGIN,
        clientScope: isCrossChain ? 'Bridge' : 'Swap',
        actionType: 'Trade',
        feeValueCommon,
        feeSpeed,
        feeGasPriceWei,
        networkFeeUsd,
        feeBlock: feeProvenance?.block ?? null,
        feeSource: feeProvenance?.source ?? null,
        feeFormulaVersion: feeProvenance?.formulaVersion ?? null,
        addressAction: stepAddressActions.swap,
        quote,
        outputChain: formState.outputChain,
        warningWasShown: Boolean(showPriceImpactCallout),
        outputAmountColor: showPriceImpactWarning ? 'red' : 'grey',
      } as const;

      if (swapMultichain) {
        // Swap is step 0 only when there's no approve; honor userNonce there.
        // When swap follows approve, it's step 1+ — strip and let prepareNonce
        // resolve, since prior step's nonce isn't known until broadcast.
        const swapIsFirstStep = !quote.transactionApprove;
        steps.push({
          kind: 'send',
          params: {
            ...swapContext,
            transaction:
              swapIsFirstStep && userNonce != null
                ? withNonce(swapMultichain, userNonce)
                : withoutNonce(swapMultichain),
            orderReport: quote.quoteId ? { quoteId: quote.quoteId, role: 'swap' } : undefined,
          },
          toaster: swapToasterView,
        });
      } else {
        steps.push({
          kind: 'order',
          params: {
            ...swapContext,
            expected: quote.intentSwap?.evm
              ? buildExpectedIntentSigning({
                  inputAmount: resolvedInputAmount,
                  inputNetwork,
                  inputFungible: inputPosition.fungible,
                  nowSeconds: Math.floor(Date.now() / 1000),
                })
              : null,
          },
          toaster: swapToasterView,
        });
      }

      await signUntilFirstBroadcast(
        steps,
        {
          wallet,
          holdToSign: false,
          bluetoothSupportEnabled: globalPreferences?.bluetoothSupportEnabled ?? null,
        },
        { resolveWhenQueuedBehind: true },
      );
      setUserFormState(resetAfterBroadcast);
    },
    onError: (error) => {
      if (error instanceof QueueAbortError) return;
      if (error instanceof QuoteExpiredError) {
        quotesQuery.refetch();
      }
      // eslint-disable-next-line no-console
      console.error('SwapForm2 sign failed', error);
    },
  });

  // Clear the sign error when any of the same form-state signals that reset
  // simulation change — a stale error no longer relates to what would be
  // signed next. Re-firing the sign mutation also clears it automatically.
  useEffect(() => {
    signMutation.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    formState.inputAmount,
    formState.inputFungibleId,
    formState.outputFungibleId,
    formState.inputChain,
    formState.outputChain,
    quote?.contractMetadata?.id,
  ]);

  // Single source of truth for: which warning card to show, whether
  // <UnverifiedWarning /> should render, whether to block auto-sign, and
  // which dangerTitle (if any) to use. See resolveTransactionWarning.
  const resolved = useMemo(
    () =>
      resolveTransactionWarning({
        quote,
        quotesQuery,
        formState,
        simulationResult,
        inputNetwork: inputNetworkConfig,
        outputNetwork: outputNetworkConfig,
        priceImpactNeedsConfirmation,
      }),
    [
      quote,
      quotesQuery,
      formState,
      simulationResult,
      inputNetworkConfig,
      outputNetworkConfig,
      priceImpactNeedsConfirmation,
    ],
  );

  const isUnverified = resolved.unverified;

  const handleSimulationCompleted = (
    result: SimulationResult,
    simulatedInput: { quote: Quote2; transactions: MultichainTransaction[] },
  ) => {
    if (
      !isSimulationCurrent(
        { ...simulatedInput, result },
        { quote, transactions: simulationTransactions },
      )
    ) {
      // A quote refresh or a fee/gas rebuild landed while the simulation was
      // in flight. Drop its verdict rather than attaching it to other inputs,
      // and do not auto-sign: the button returns to its idle state.
      setSimulation(null);
      return;
    }
    setSimulation({ ...simulatedInput, result });
    // Re-resolve with the *fresh* result rather than relying on the state
    // we just scheduled — `simulationResult` is still stale on this render.
    const fresh = resolveTransactionWarning({
      quote,
      quotesQuery,
      formState,
      simulationResult: result,
      inputNetwork: inputNetworkConfig,
      outputNetwork: outputNetworkConfig,
      priceImpactNeedsConfirmation,
    });
    if (fresh.blocksAutoSign) {
      return;
    }
    handleSignTransaction({ ...simulatedInput, result });
  };

  const cancelToastRef = useRef<PopoverToastHandle>(null);
  const handleCancel = () => {
    setUserFormState(() => ({}));
    cancelToastRef.current?.showToast();
  };

  const location = useLocation();
  const walletSelectTo = useMemo(() => {
    const params = new URLSearchParams();
    for (const key of SWAP_FORM_SEARCH_PARAM_KEYS) {
      params.append('clearSearchParams', key);
    }
    return { pathname: '/wallet-select', search: `?${params.toString()}` };
  }, []);
  const walletSelectState = useMemo(
    () => ({ from: `${location.pathname}${location.search}` }),
    [location.pathname, location.search],
  );

  return (
    <>
      <div className={styles.absoluteHeader}>
        <HStack gap={8} alignItems="center">
          <Button
            kind="ghost"
            size={36}
            style={{ padding: 6 }}
            title="Swap settings"
            onClick={settingsDialog.openDialog}
          >
            <SettingsIcon style={{ display: 'block' }} />
          </Button>
          <UnstyledLink to={walletSelectTo} state={walletSelectState} title="Change Wallet">
            <WalletAvatar active={false} address={address} size={24} borderRadius={6} />
          </UnstyledLink>
        </HStack>
      </div>
      <SwapSettingsDialog open={settingsDialog.open} onClose={settingsDialog.closeDialog} />
      <SwapOnboardingDialog open={showSwapOnboarding} onClose={closeSwapOnboarding} />
      <PageColumn>
        <PageTop />
        <NavigationTitle title="Swap" />
        <VStack
          gap={24}
          style={{
            position: 'relative',
            flex: 1,
            alignContent: 'start',
            paddingBottom: 112,
          }}
        >
          <div className={styles.formContainer}>
            <InputPosition
              formState={formState}
              onChange={setFormState}
              onSelectFungible={selectInput}
              position={inputPosition}
              positions={positions}
              resolvedInputAmount={resolvedInputAmount}
              payFiat={payFiat}
            />
            <MiddleLine />
            <ReverseButton onClick={reverseTokens} />
            <OutputPosition
              onSelectFungible={selectOutput}
              position={outputPosition}
              outputAmount={quote?.outputAmount?.quantity ?? null}
              receiveFiat={receiveFiat}
              positions={positions}
              receiverPositions={receivePositions}
              networks={networks}
              priceImpact={priceImpact}
              inputChainId={formState.inputChain || null}
              outputChainId={formState.outputChain || null}
              inputKind={formState.inputKind ?? 'token'}
              defaultPending={outputDefaultPending}
            />
          </div>
          <ReceiverAddressSelector
            formState={formState}
            onChange={setFormState}
            networks={networks}
            isCrossEcosystem={isCrossEcosystem}
            receiverEcosystemMismatch={receiverEcosystemMismatch}
            receiveToAnotherAddress={preferences?.receiveToAnotherAddress ?? false}
          />
          <QuoteDetails
            quote={quote}
            quotesQuery={quotesQuery}
            formState={formState}
            networks={networks}
            address={address}
            gasPrices={gasPrices ?? null}
            configuration={configuration}
            onConfigurationChange={handleConfigurationChange}
            onProviderChange={setUserQuoteId}
          />
          <TransactionWarning warning={resolved.warning} />
          {showPriceImpactCallout ? <PriceImpactWarning priceImpact={priceImpact} /> : null}
          {isUnverified ? (
            <UnverifiedWarning reason={resolved.unverifiedReason ?? undefined} />
          ) : null}
          <UKDisclaimer />
          <USDisclaimer />
        </VStack>
      </PageColumn>
      <PopoverToast
        ref={cancelToastRef}
        style={{
          bottom: 'calc(100px + var(--technical-panel-bottom-height, 0px))',
        }}
      >
        Swap cancelled! No funds were sent
      </PopoverToast>
      <div className={styles.absoluteFooter}>
        <Spacer height={16} />
        {signMutation.isError && !(signMutation.error instanceof QueueAbortError) ? (
          <VStack gap={0} style={{ paddingBottom: 8 }}>
            <ErrorMessage
              error={getError(signMutation.error)}
              hardwareError={getHardwareError(signMutation.error)}
            />
          </VStack>
        ) : null}
        {wallet && isReadonlyAccount(wallet) && !readonlyWallDisabled ? (
          <ReadonlySignButton wallet={wallet} />
        ) : wallet && topUp ? (
          <TopUpWalletCTA wallet={wallet} label={topUp.label} depositTarget={topUp.depositTarget} />
        ) : (
          <SwapButton
            address={address}
            formState={formState}
            quote={quote}
            quotesQuery={quotesQuery}
            transactions={simulationTransactions}
            simulation={simulation}
            signing={signMutation.isLoading}
            isCrossEcosystem={isCrossEcosystem}
            receiverEcosystemMismatch={receiverEcosystemMismatch}
            isCrossChain={isCrossChain}
            onSimulationCompleted={handleSimulationCompleted}
            onSign={() => {
              // Only the quote + transactions the current verdict belongs to
              // may be signed; anything else re-simulates in SwapButton.
              if (simulation && simulationIsCurrent) {
                handleSignTransaction(simulation);
              }
            }}
            onCancel={handleCancel}
            dangerTitle={resolved.dangerTitle ?? undefined}
          />
        )}
        <PageBottom />
      </div>
    </>
  );
}

/** Sets initial chainInput to last used chain for current address */
function SwapFormWrapper({ address, ready }: { address: string; ready: boolean }) {
  const { currency } = useCurrency();
  const navigationType = useNavigationType();
  const isBackOrForward = navigationType === 'POP';
  const [searchParams, setSearchParams] = useSearchParams();
  const [prepared, setPrepared] = useState(isBackOrForward || searchParams.has('inputChain'));
  const { data: lastUsedChain, isFetchedAfterMount } = useQuery({
    enabled: ready && !prepared,
    // Avoid using stale value. Leaving form and coming back should use new value instantly
    staleTime: 0,
    queryKey: ['wallet/getLastSwapChainByAddress', address],
    queryFn: () => walletPort.request('getLastSwapChainByAddress', { address }),
  });

  const refetchInterval = usePositionsRefetchInterval(20000);
  const { data, dataUpdatedAt, isError, refetch } = useWalletSimplePositions(
    { address, currency },
    { source: useHttpClientSource() },
    { enabled: ready, refetchInterval },
  );

  // Confidential Positions arrive zeroed until revealed; hide them from the picker
  const positions = useMemo(
    () => data?.data.filter((position) => !position.amount.encrypted),
    [data],
  );

  const { networks, isFetching } = useNetworks();

  useEffect(() => {
    if (prepared || !isFetchedAfterMount || !networks) {
      return;
    }
    if (lastUsedChain && isSwapChainSupported(networks, lastUsedChain)) {
      searchParams.set('inputChain', lastUsedChain);
      setSearchParams(searchParams, { replace: true });
    }
    setPrepared(true);
  }, [isFetchedAfterMount, lastUsedChain, networks, prepared, searchParams, setSearchParams]);

  return isError ? (
    <SwapFormError onReload={() => refetch()} />
  ) : prepared && positions && networks && !isFetching ? (
    <SwapFormComponent
      address={address}
      positions={positions}
      positionsUpdatedAt={dataUpdatedAt}
      networks={networks}
    />
  ) : (
    <SwapFormSkeleton />
  );
}

export function SwapForm2() {
  useBackgroundKind({ kind: 'white' });
  const { preferences } = usePreferences();
  const { singleAddress: address, ready } = useAddressParams();
  if (preferences?.testnetMode?.on) {
    return <Navigate to="/" />;
  }
  return <SwapFormWrapper address={address} ready={ready} />;
}

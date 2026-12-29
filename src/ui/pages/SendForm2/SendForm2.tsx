import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import BigNumber from 'bignumber.js';
import { useStore } from 'src/shared/store/useStore';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useCurrency } from 'src/modules/currency/useCurrency';
import type { CustomConfiguration } from 'src/shared/types/TransactionConfiguration';
import { equal } from 'src/modules/fast-deep-equal';
import { useEvent } from 'src/ui/shared/useEvent';
import { emitter } from 'src/ui/shared/events';
import { toNetworkFeeAnalyticsLevel } from 'src/shared/types/network-fee-events';
import { useHttpClientSource } from 'src/modules/zerion-api/hooks/useHttpClientSource';
import { useWalletSimplePositions } from 'src/modules/zerion-api/hooks/useWalletSimplePositions';
import { useWalletNftPosition } from 'src/modules/zerion-api/hooks/useWalletNftPosition';
import { useWalletPortfolio } from 'src/modules/zerion-api/hooks/useWalletPortfolio';
import { useAssetListFungibles } from 'src/modules/zerion-api/hooks/useAssetListFungibles';
import { usePositionsRefetchInterval } from 'src/ui/transactions/usePositionsRefetchInterval';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';
import { useNetworks } from 'src/modules/networks/useNetworks';
import type { Networks } from 'src/modules/networks/Networks';
import { createChain } from 'src/modules/networks/Chain';
import { useGasPrices } from 'src/ui/shared/requests/useGasPrices';
import type { MultichainTransaction } from 'src/shared/types/MultichainTransaction';
import {
  getBaseFee,
  getConfigurationEffectiveGasPrice,
  getNetworkFeeRatioForConfiguration,
  getSwapOriginalEffectiveGasPrice,
  scaleNetworkFee,
} from 'src/ui/components/NetworkFeeDialog2/getNetworkFeeForSpeed';
import { getFeeProvenance } from 'src/modules/ethereum/transactions/gasPrices/provenance';
import {
  CLEARED_NETWORK_FEE_OVERRIDES,
  fromConfiguration,
  toConfiguration,
} from 'src/ui/shared/forms/networkFeeConfiguration';
import { useNetworkFeePreference } from 'src/ui/shared/useNetworkFeePreference';
import { PageColumn } from 'src/ui/components/PageColumn/PageColumn';
import { PageTop } from 'src/ui/components/PageTop/PageTop';
import { PageBottom } from 'src/ui/components/PageBottom';
import { NavigationTitle } from 'src/ui/components/NavigationTitle/NavigationTitle';
import { UnstyledLink } from 'src/ui/ui-kit/UnstyledLink/UnstyledLink';
import { WalletAvatar } from 'src/ui/components/WalletAvatar';
import { useBackgroundKind } from 'src/ui/components/Background';
import { queryClient } from 'src/ui/shared/requests/queryClient';
import { useAddressParams } from 'src/ui/shared/user-address/useAddressParams';
import { walletPort } from 'src/ui/shared/channels';
import { KeyboardShortcut } from 'src/ui/components/KeyboardShortcut';
import { useDialog2 } from 'src/ui/ui-kit/ModalDialogs/Dialog2';
import { resolveTokenValue } from 'src/ui/components/AmountInput/inputKind';
import { VStack } from 'src/ui/ui-kit/VStack';
import { Spacer } from 'src/ui/ui-kit/Spacer';
import { invariant } from 'src/shared/invariant';
import { isReadonlyAccount } from 'src/shared/types/validators';
import { isNumeric } from 'src/shared/isNumeric';
import { isEthereumAddress } from 'src/shared/isEthereumAddress';
import { useGlobalPreferences, usePreferences } from 'src/ui/features/preferences/usePreferences';
import { devMenuStore } from 'src/ui/features/dev-menu/store';
import { INTERNAL_ORIGIN } from 'src/background/constants';
import {
  signUntilFirstBroadcast,
  QueueAbortError,
  type SignStep,
} from 'src/ui/components/TransactionSigner';
import { ErrorMessage } from 'src/ui/shared/error-display/ErrorMessage';
import { getError } from 'src/shared/errors/getErrorBase';
import { getHardwareError } from '@zeriontech/hardware-wallet-connection';
import {
  createSendTokenAddressAction,
  createSendNFTAddressAction,
} from 'src/modules/ethereum/transactions/addressAction/addressActionMain';
import type { SimulationResult } from 'src/ui/shared/requests/useSimulateTransactions';
import { TransactionWarning, UnverifiedWarning } from 'src/ui/components/PreSignWarning';
import { ReadonlySignButton } from 'src/ui/components/HoldToSignButton';
import { useReceiverName } from 'src/ui/components/ReceiverAddressDialog';
import { useUnknownReceiverGate } from 'src/ui/components/UnknownReceiverDialog';
import { PopoverToast } from 'src/ui/pages/Settings/PopoverToast';
import type { PopoverToastHandle } from 'src/ui/pages/Settings/PopoverToast';
import { isMatchForEcosystem } from 'src/shared/wallet/shared';
import { getAddressType } from 'src/shared/wallet/classifiers';
import type { BlockchainType } from 'src/shared/wallet/classifiers';
import { UIText } from 'src/ui/ui-kit/UIText';
import { whiteBackgroundKind } from 'src/ui/components/Background/Background';
import { fungiblePositionToAddressPosition } from 'src/ui/shared/requests/shared/fungiblePositionToAddressPosition';
import { updateRecentAddresses } from './shared/updateRecentAddresses';
import { toClientSendTransaction } from './shared/toClientSendTransaction';
import type { SendFormState2 } from './types';
import { useFormState } from './useFormState';
import { useInputPosition } from './useInputPosition';
import { useSendTransaction } from './useSendTransaction';
import { resolveSendSlot } from './resolveSendSlot';
import { exceedsBalance as resolveExceedsBalance } from './exceedsBalance';
import { resolveSendTopUpTarget } from './resolveSendTopUpTarget';
import { BaseEthTopUp, resolveLocalBaseEthTarget } from './BaseEthTopUp';
import { ArbitrumUsdcTopUp } from './ArbitrumUsdcTopUp';
import { SolanaSendTopUp } from './SolanaSendTopUp';
import { SendTopUpCTA } from './SendTopUpCTA';
import { nftPositionToDefiSdkNft } from './shared/nftPositionToDefiSdkNft';
import { InputPosition } from './InputPosition';
import { InputNftPosition } from './InputNftPosition';
import { isAmountEditPending } from './shared/amountEditPending';
import { isNftAmountEditable } from './shared/nftRequestAmount';
import { NftPreview } from './NftPreview';
import { AssetSelectorDialog } from './PositionSelector/AssetSelectorDialog';
import { CustomDataField } from './CustomDataField';
import { ReceiverAddressSelector } from './ReceiverAddressSelector';
import { SendDetails } from './SendDetails';
import { SendButton } from './SendButton';
import { resolveSendTransactionWarning } from './TransactionWarning';
import { useNetworkFeeFiatValue } from './shared/useNetworkFeeFiatValue';
import { SendFormSkeleton } from './SendFormSkeleton';
import * as styles from './SendForm2.module.css';

/**
 * Clears transient per-send inputs after a successful broadcast: the amount,
 * custom data, nonce, and all network-fee overrides. The token/NFT/chain
 * selection and the recipient are preserved (and stay in the URL) so the user
 * keeps the asset and recipient they just used instead of the form snapping
 * back to the highest-value position with an empty recipient.
 */
function resetAfterBroadcast(state: Partial<SendFormState2>): Partial<SendFormState2> {
  return {
    ...state,
    ...CLEARED_NETWORK_FEE_OVERRIDES,
    inputAmount: undefined,
    inputKind: undefined,
    nftAmount: undefined,
    data: undefined,
    nonce: undefined,
  };
}

function SendFormComponent({
  address,
  positions,
  networks,
}: {
  address: string;
  positions: FungiblePosition[];
  networks: Networks;
}) {
  const { currency } = useCurrency();
  const source = useHttpClientSource();
  const [formState, handleChange, setUserFormState, selectFungible, selectNft] = useFormState({
    address,
    positions,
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
          flow: 'send',
        });
      }
      saveNetworkFee(value.networkFee);
    }
    const partial = fromConfiguration(value);
    setUserFormState((state) => ({ ...state, ...partial }));
  });

  const [lastTokensNetwork, setLastTokensNetwork] = useState<string | null>(null);
  const [lastNftsNetwork, setLastNftsNetwork] = useState<string | null>(null);

  const selectorDialog = useDialog2();

  const { position } = useInputPosition({
    address,
    formState,
    positions,
    networks,
  });

  const inputPrice = position?.fungible.meta.price ?? null;
  const inputKind = formState.inputKind ?? 'token';
  const resolvedInputAmount = useMemo(() => {
    if (!formState.inputAmount) return null;
    return resolveTokenValue(formState.inputAmount, inputKind, inputPrice);
  }, [formState.inputAmount, inputKind, inputPrice]);

  const nftEnabled = Boolean(formState.nftId);
  const { data: nftResponse, isLoading: nftLoading } = useWalletNftPosition(
    { address, currency, nftId: formState.nftId ?? '' },
    { source },
    { enabled: nftEnabled },
  );
  const nftPosition = nftResponse?.data ?? null;

  const { data: portfolioData } = useWalletPortfolio(
    { addresses: [address], currency },
    { source },
  );
  const nftChainsDistribution = useMemo(
    () => portfolioData?.data?.nftChainsDistribution ?? {},
    [portfolioData],
  );

  const { data: wallet } = useQuery({
    queryKey: ['wallet/uiGetCurrentWallet'],
    queryFn: () => walletPort.request('uiGetCurrentWallet'),
    useErrorBoundary: true,
  });

  const { preferences, setPreferences } = usePreferences();
  const { globalPreferences } = useGlobalPreferences();
  const { readonlyWallOverride } = useStore(devMenuStore);
  const readonlyWallDisabled = readonlyWallOverride === 'disabled';

  const isNftMode = Boolean(formState.nftId);
  const defaultMode = isNftMode ? 'nfts' : 'tokens';

  // Custom data lives in a standing frame under the asset fieldset whenever the
  // Developer Tools "Custom Data" preference is on. Token mode only: appending
  // calldata to an NFT transfer has no use case, and `selectNft` clears the
  // value so nothing can be attached while the field is hidden.
  const showCustomData = Boolean(
    preferences?.configurableTransactionData && isEthereumAddress(address) && !isNftMode,
  );

  const handleSelectFungible = useCallback(
    (chainId: string, fungibleId: string) => {
      selectFungible(chainId, fungibleId);
    },
    [selectFungible],
  );

  const handleSelectNft = useCallback(
    (nftId: string, chainId: string) => {
      selectNft(nftId, chainId);
    },
    [selectNft],
  );

  const ecosystemMismatch = useMemo(() => {
    if (!formState.to) return null;
    let recipientEcosystem: BlockchainType;
    try {
      recipientEcosystem = getAddressType(formState.to);
    } catch {
      return null;
    }
    if (isMatchForEcosystem(address, recipientEcosystem)) return null;
    const senderEcosystem: BlockchainType = isMatchForEcosystem(address, 'evm') ? 'evm' : 'solana';
    const label = (e: BlockchainType) => (e === 'evm' ? 'Ethereum' : 'Solana');
    return `Recipient is on ${label(
      recipientEcosystem,
    )}, but sending wallet is on ${label(senderEcosystem)}.`;
  }, [address, formState.to]);

  const sendNetwork = useMemo(() => {
    if (!formState.inputChain) return null;
    return networks.getNetworkByName(createChain(formState.inputChain)) ?? null;
  }, [networks, formState.inputChain]);

  const exceedsBalance = resolveExceedsBalance({
    formState,
    inputPrice,
    balanceQuantity: isNftMode
      ? (nftPosition?.amount.quantity ?? null)
      : (position?.amount.quantity ?? null),
  });

  const debouncedAmount = isNftMode ? formState.nftAmount : formState.inputAmount;
  const [amountDraft, setAmountDraft] = useState<string | null>(null);
  useEffect(() => {
    setAmountDraft(null);
  }, [debouncedAmount, inputKind, formState.inputFungibleId, formState.nftId]);
  const amountEditPending = isAmountEditPending(amountDraft, debouncedAmount);

  const { data: sendData, isLoading: sendDataLoading } = useSendTransaction({
    address,
    formState,
    position,
    resolvedInputAmount,
    network: sendNetwork,
    exceedsBalance,
    amountEditPending,
    nftAmountEditable: isNftAmountEditable(nftPosition),
    enabled: !ecosystemMismatch,
  });

  const sendQuote = sendData?.sendQuote ?? null;
  const sendInputAmount = sendData?.inputAmount ?? null;
  const sendError = sendData?.error ?? null;

  const slot = resolveSendSlot(
    sendData ? { error: sendError, networkFee: sendQuote?.networkFee ?? null } : null,
    {
      assetSymbol: position?.fungible.symbol ?? null,
      nativeAssetSymbol: sendNetwork?.baseAsset?.symbol ?? null,
    },
  );

  // Single shared gas-prices fetch for the send chain. Powers preset pricing in
  // the network-fee dialog, the live displayed-fee scaling, and the gas applied
  // at sign time. Gas changes never refetch the send quote.
  const inputChainForGas = useMemo(
    () => (formState.inputChain ? createChain(formState.inputChain) : null),
    [formState.inputChain],
  );
  const { data: gasPrices } = useGasPrices(inputChainForGas, {
    refetchInterval: 20000,
    keepPreviousData: true,
  });

  // User gas overrides are applied to the backend transaction at sign time only
  // when the user actually customized the fee; otherwise the backend-priced
  // transaction is signed untouched. The displayed fee follows the same rule.
  const hasNetworkFeeOverride = Boolean(
    formState.maxFee ||
    formState.maxPriorityFee ||
    formState.gasPrice ||
    formState.gasLimit ||
    formState.networkFeeSpeed ||
    configuration.networkFee.speed !== 'fast',
  );
  const baseFee = getBaseFee(gasPrices ?? null);
  const displayFeeRatio = getNetworkFeeRatioForConfiguration(
    sendQuote,
    configuration.networkFee,
    gasPrices ?? null,
    baseFee,
  );
  const displayedNetworkFee = sendQuote?.networkFee
    ? hasNetworkFeeOverride
      ? scaleNetworkFee(sendQuote.networkFee, displayFeeRatio)
      : sendQuote.networkFee
    : null;
  const displayedFee = useNetworkFeeFiatValue({
    networkFee: displayedNetworkFee,
    network: sendNetwork,
    currency,
  });
  const feeGasPriceWei = hasNetworkFeeOverride
    ? getConfigurationEffectiveGasPrice(configuration.networkFee, gasPrices ?? null, baseFee)
    : getSwapOriginalEffectiveGasPrice(sendQuote, baseFee);
  const feeProvenance = getFeeProvenance(gasPrices ?? null, configuration.networkFee.speed);
  const networkFeeUsd = displayedNetworkFee?.amount?.usdValue ?? displayedFee.feeFiatValue ?? null;

  // The client transaction we simulate and sign (see toClientSendTransaction).
  const clientTransaction = useMemo<MultichainTransaction | null>(
    () =>
      toClientSendTransaction(sendQuote?.transactionSwap, {
        hasNetworkFeeOverride,
        configuration,
        gasPrices: gasPrices ?? null,
      }),
    [sendQuote, hasNetworkFeeOverride, configuration, gasPrices],
  );

  const clientTransactionRef = useRef(clientTransaction);
  clientTransactionRef.current = clientTransaction;

  // Reset simulation/sign state when form state changes meaningfully.
  const [simulationResult, setSimulationResult] = useState<SimulationResult>(null);
  const [hasSimulated, setHasSimulated] = useState(false);

  useEffect(() => {
    setSimulationResult(null);
    setHasSimulated(false);
  }, [
    formState.inputChain,
    formState.inputFungibleId,
    formState.inputAmount,
    formState.inputKind,
    formState.nftId,
    formState.nftAmount,
    formState.to,
    formState.data,
    formState.nonce,
    formState.gasLimit,
    formState.maxFee,
    formState.maxPriorityFee,
    formState.gasPrice,
    formState.networkFeeSpeed,
    amountEditPending,
  ]);

  const resolved = useMemo(
    () =>
      resolveSendTransactionWarning({
        simulationResult,
        backendError: sendError,
        assetSymbol: position?.fungible.symbol ?? null,
        nativeAssetSymbol: sendNetwork?.baseAsset?.symbol ?? null,
      }),
    [simulationResult, sendError, position, sendNetwork],
  );

  // USD price lookup for analytics — mirrors SwapForm2.
  const { data: inputFungibleUsdInfo } = useAssetListFungibles(
    formState.inputFungibleId
      ? { fungibleIds: [formState.inputFungibleId], currency: 'usd' }
      : { currency: 'usd' },
  );

  // Resolve the recipient to a friendly name (address book → wallet/watchlist
  // → domain handle) so the transaction toaster can show it instead of a raw
  // address. Resolved here in the form because the toaster is a global
  // singleton and can't run per-recipient lookups itself.
  const recipientName = useReceiverName(formState.to);

  const cancelToastRef = useRef<PopoverToastHandle>(null);
  const handleCancel = () => {
    setUserFormState(resetAfterBroadcast);
    queryClient.invalidateQueries(['transactionGetSend']);
    cancelToastRef.current?.showToast();
  };

  const { mutate: handleSignTransaction, ...signMutation } = useMutation({
    mutationFn: async (result: SimulationResult) => {
      invariant(wallet, 'Wallet must be loaded to sign');
      invariant(clientTransaction, 'Send transaction must be prepared');
      invariant(sendNetwork, 'Network must be defined');
      invariant(position, 'Position must be defined');
      invariant(formState.to, 'Recipient must be set');

      const addressPosition = fungiblePositionToAddressPosition(position);
      const interpretationAction = result?.data?.action ?? null;

      const userNonce =
        formState.nonce != null && isNumeric(formState.nonce) ? parseInt(formState.nonce) : null;

      // `clientTransaction` already has the selected network-fee override
      // applied. The prepared EVM tx comes back with a nonce that's stale once
      // another queue is in flight. Strip it so prepareNonce recomputes against
      // the freshest local+RPC state at sign time. Exception: a user-entered
      // nonce in form state overrides.
      const finalTransaction = clientTransaction.evm
        ? userNonce != null
          ? { evm: { ...clientTransaction.evm, nonce: userNonce } }
          : (() => {
              const { nonce: _omit, ...rest } = clientTransaction.evm;
              return { evm: rest as typeof clientTransaction.evm };
            })()
        : clientTransaction;

      const feeValueCommon = displayedNetworkFee?.amount?.quantity ?? null;

      const inputUsdPrice = inputFungibleUsdInfo?.data?.at(0)?.meta.price ?? null;
      const tokenPrice = position.fungible.meta.price;

      // Backend may shave gas off a max-send and return a different amount.
      // Use the backend's authoritative amount where present.
      const backendInputAmount = sendInputAmount;
      const sendQuantity =
        backendInputAmount?.quantity ?? resolvedInputAmount ?? formState.nftAmount ?? '';
      const quantityBn = sendQuantity ? new BigNumber(sendQuantity) : null;
      const sendAmount = backendInputAmount
        ? { ...backendInputAmount, currency }
        : {
            currency,
            quantity: sendQuantity,
            value:
              quantityBn && tokenPrice != null
                ? quantityBn.multipliedBy(tokenPrice).toNumber()
                : null,
            usdValue:
              quantityBn && inputUsdPrice != null
                ? quantityBn.multipliedBy(inputUsdPrice).toNumber()
                : null,
          };

      const fallbackAddressAction =
        isNftMode && nftPosition
          ? createSendNFTAddressAction({
              address,
              hash: null,
              explorerUrl: null,
              transaction: finalTransaction,
              network: sendNetwork,
              receiverAddress: formState.to,
              sendAsset: nftPositionToDefiSdkNft(nftPosition),
              sendAmount: {
                currency,
                quantity: formState.nftAmount ?? '1',
                value: null,
                usdValue: null,
              },
            })
          : createSendTokenAddressAction({
              address,
              hash: null,
              explorerUrl: null,
              transaction: finalTransaction,
              network: sendNetwork,
              receiverAddress: formState.to,
              sendAsset: addressPosition.asset,
              sendAmount,
            });

      const tokenIconUrl = isNftMode
        ? (nftPosition?.nft.metadata?.content?.imageUrl ??
          nftPosition?.nft.metadata?.content?.imagePreviewUrl ??
          null)
        : position.fungible.iconUrl;
      const tokenSymbol = isNftMode
        ? (nftPosition?.nft.metadata?.name ?? nftPosition?.nft.collection?.name ?? 'NFT')
        : position.fungible.symbol;

      const steps: SignStep[] = [
        {
          kind: 'send',
          params: {
            transaction: finalTransaction,
            chain: formState.inputChain,
            initiator: INTERNAL_ORIGIN,
            clientScope: 'Send',
            feeValueCommon,
            feeSpeed: configuration.networkFee.speed,
            feeGasPriceWei,
            networkFeeUsd,
            feeBlock: feeProvenance?.block ?? null,
            feeSource: feeProvenance?.source ?? null,
            feeFormulaVersion: feeProvenance?.formulaVersion ?? null,
            addressAction: interpretationAction ?? fallbackAddressAction,
            warningWasShown: Boolean(resolved.warning),
            outputAmountColor: 'grey',
          },
          toaster: {
            kind: 'send',
            explorerUrlTemplate: sendNetwork.explorer?.txUrl ?? null,
            token: { symbol: tokenSymbol, iconUrl: tokenIconUrl },
            chain: { iconUrl: sendNetwork.iconUrl ?? null },
            recipient: {
              address: formState.to,
              name: recipientName ?? undefined,
            },
            isNft: isNftMode,
          },
        },
      ];

      await signUntilFirstBroadcast(
        steps,
        {
          wallet,
          holdToSign: false,
          bluetoothSupportEnabled: globalPreferences?.bluetoothSupportEnabled ?? null,
        },
        { resolveWhenQueuedBehind: true },
      );
      if (preferences && formState.to) {
        setPreferences({
          recentAddresses: updateRecentAddresses(formState.to, preferences.recentAddresses),
        });
      }
      setUserFormState(resetAfterBroadcast);
      queryClient.invalidateQueries(['transactionGetSend']);
    },
    onError: (error) => {
      if (error instanceof QueueAbortError) return;
      // eslint-disable-next-line no-console
      console.error('SendForm2 sign failed', error);
    },
  });

  useEffect(() => {
    signMutation.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    formState.inputChain,
    formState.inputFungibleId,
    formState.inputAmount,
    formState.inputKind,
    formState.nftId,
    formState.nftAmount,
    formState.to,
    formState.data,
    formState.nonce,
    formState.gasLimit,
    formState.maxFee,
    formState.maxPriorityFee,
    formState.gasPrice,
    formState.networkFeeSpeed,
  ]);

  // An **Unknown receiver** gets one more confirmation before anything is
  // signed. The gate wraps the sign call, not the button, so it covers both
  // entry points below — the clean auto-sign and the post-warning second tap.
  const { guardedSign, dialog: unknownReceiverDialog } = useUnknownReceiverGate({
    senderAddress: address,
    to: formState.to,
    network: sendNetwork,
    warning: resolved.warning,
    sign: handleSignTransaction,
    // Reaching the confirmation counts as having simulated: dismissing it
    // leaves the footer on "Confirm Send" instead of re-simulating.
    onIntercept: () => setHasSimulated(true),
  });

  const handleSimulationCompleted = (
    result: SimulationResult,
    simulatedTransaction: MultichainTransaction,
  ) => {
    if (!equal(simulatedTransaction, clientTransactionRef.current)) {
      return;
    }
    setSimulationResult(result);
    const fresh = resolveSendTransactionWarning({
      simulationResult: result,
      backendError: sendError,
      assetSymbol: position?.fungible.symbol ?? null,
      nativeAssetSymbol: sendNetwork?.baseAsset?.symbol ?? null,
    });
    if (fresh.blocksAutoSign) {
      setHasSimulated(true);
      return;
    }
    guardedSign(result);
  };

  const evmTx = clientTransaction?.evm ?? null;
  const fundingNetwork =
    preferences &&
    !preferences.testnetMode?.on &&
    wallet?.address.toLowerCase() === address.toLowerCase()
      ? sendNetwork
      : null;
  const canShowLocalFunding = !sendData && !hasSimulated && !signMutation.isLoading;
  const localTarget = canShowLocalFunding
    ? resolveLocalBaseEthTarget({ formState, positions, exceedsBalance, amountEditPending })
    : null;

  return (
    <>
      <PageColumn>
        <NavigationTitle
          title="Send"
          elementEnd={
            wallet ? (
              <UnstyledLink
                to="/wallet-select"
                title="Change Wallet"
                style={{ justifySelf: 'center' }}
              >
                <WalletAvatar active={false} address={address} size={24} borderRadius={6} />
              </UnstyledLink>
            ) : null
          }
        />
        <PageTop />
        <KeyboardShortcut
          combination="shift+up"
          availableDuringInputs={true}
          disabled={selectorDialog.open}
          onKeyDown={selectorDialog.openDialog}
        />
        <VStack gap={16} style={{ paddingBottom: 112 }}>
          <VStack gap={8}>
            <ReceiverAddressSelector
              formState={formState}
              onChange={handleChange}
              senderAddress={address}
            />
            {ecosystemMismatch ? (
              <UIText
                kind="caption/regular"
                color="var(--negative-500)"
                style={{ paddingLeft: 16 }}
              >
                {ecosystemMismatch}
              </UIText>
            ) : null}
          </VStack>
          <VStack gap={8}>
            {isNftMode ? (
              <>
                <InputNftPosition
                  formState={formState}
                  onChange={handleChange}
                  nftPosition={nftPosition}
                  onOpenSelector={selectorDialog.openDialog}
                  onAmountDraft={setAmountDraft}
                />
                <NftPreview position={nftPosition} isLoading={nftLoading} />
              </>
            ) : (
              <InputPosition
                formState={formState}
                onChange={handleChange}
                position={position}
                resolvedInputAmount={resolvedInputAmount}
                onOpenSelector={selectorDialog.openDialog}
                onAmountDraft={setAmountDraft}
              />
            )}
          </VStack>
          {showCustomData ? (
            <CustomDataField
              value={formState.data ?? null}
              onChange={(value) => handleChange('data', value)}
            />
          ) : null}
          {slot.details ? (
            <SendDetails
              inputChain={formState.inputChain}
              networks={networks}
              sendQuote={sendQuote}
              displayedNetworkFee={displayedNetworkFee}
              hasNetworkFeeOverride={hasNetworkFeeOverride}
              network={sendNetwork}
              evmTx={evmTx}
              address={address}
              gasPrices={gasPrices ?? null}
              configuration={configuration}
              onConfigurationChange={handleConfigurationChange}
              userNonce={formState.nonce ?? null}
              onNonceChange={(nonce) => handleChange('nonce', nonce ?? undefined)}
              isLoading={sendDataLoading}
              receivedAmount={sendInputAmount}
              typedAmount={resolvedInputAmount}
              tokenSymbol={position?.fungible.symbol ?? null}
            />
          ) : null}
          <TransactionWarning warning={resolved.warning} />
          {resolved.unverified ? <UnverifiedWarning /> : null}
          {wallet &&
          canShowLocalFunding &&
          exceedsBalance &&
          !amountEditPending &&
          formState.inputChain === 'solana' ? (
            <SolanaSendTopUp
              key={address}
              wallet={wallet}
              sender={address}
              network={fundingNetwork}
              formState={formState}
              positions={positions}
            />
          ) : null}
          {wallet &&
          canShowLocalFunding &&
          exceedsBalance &&
          !amountEditPending &&
          formState.inputChain === 'arbitrum' ? (
            <ArbitrumUsdcTopUp
              key={address}
              wallet={wallet}
              sender={address}
              network={fundingNetwork}
              source={networks.getNetworkByName(createChain('binance-smart-chain')) ?? null}
              formState={formState}
              positions={positions}
            />
          ) : null}
          {wallet && localTarget ? (
            <BaseEthTopUp wallet={wallet} network={fundingNetwork} {...localTarget} />
          ) : null}
        </VStack>
        <AssetSelectorDialog
          open={selectorDialog.open}
          onClose={selectorDialog.closeDialog}
          defaultMode={defaultMode}
          address={address}
          positions={positions}
          networks={networks}
          nftChainsDistribution={nftChainsDistribution}
          isPortfolioLoading={!portfolioData}
          selectedNftId={formState.nftId ?? null}
          defaultTokensNetwork={lastTokensNetwork}
          defaultNftsNetwork={lastNftsNetwork}
          onTokensNetworkChange={setLastTokensNetwork}
          onNftsNetworkChange={setLastNftsNetwork}
          onSelectFungible={handleSelectFungible}
          onSelectNft={handleSelectNft}
        />
      </PageColumn>
      <PopoverToast
        ref={cancelToastRef}
        style={{
          bottom: 'calc(100px + var(--technical-panel-bottom-height, 0px))',
        }}
      >
        Send cancelled! No funds were sent
      </PopoverToast>
      {unknownReceiverDialog}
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
        ) : wallet && slot.button === 'top-up' ? (
          <SendTopUpCTA
            wallet={wallet}
            nativeBalance={
              positions.find(
                (p) =>
                  p.chain.id === sendNetwork?.id && p.fungible.id === sendNetwork?.baseAsset?.id,
              )?.amount.quantity
            }
            mainnetNetwork={fundingNetwork}
            depositTarget={resolveSendTopUpTarget({
              error: sendError,
              formState,
              baseAssetId: sendNetwork?.baseAsset?.id ?? null,
            })}
          />
        ) : (
          <SendButton
            address={address}
            formState={formState}
            transaction={clientTransaction}
            simulated={hasSimulated}
            signing={signMutation.isLoading}
            isPreparingTransaction={sendDataLoading}
            slotButton={slot.button}
            exceedsBalance={exceedsBalance}
            onSimulationCompleted={handleSimulationCompleted}
            onSign={() => guardedSign(simulationResult)}
            onCancel={handleCancel}
            dangerTitle={resolved.dangerTitle ?? undefined}
          />
        )}
        <PageBottom />
      </div>
    </>
  );
}

function SendFormWrapper({ address, ready }: { address: string; ready: boolean }) {
  useBackgroundKind(whiteBackgroundKind);
  const { currency } = useCurrency();
  const refetchInterval = usePositionsRefetchInterval(20000);
  const { data, isError } = useWalletSimplePositions(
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

  if (isError) return null;
  if (!positions || !networks || isFetching) return <SendFormSkeleton />;

  return <SendFormComponent address={address} positions={positions} networks={networks} />;
}

export function SendForm2() {
  const { singleAddress: address, ready } = useAddressParams();
  return <SendFormWrapper address={address} ready={ready} />;
}

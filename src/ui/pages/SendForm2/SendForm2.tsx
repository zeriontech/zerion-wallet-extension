import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { INTERNAL_ORIGIN } from 'src/background/constants';
import { useCurrency } from 'src/modules/currency/useCurrency';
import { createChain } from 'src/modules/networks/Chain';
import { Networks } from 'src/modules/networks/Networks';
import { getNetworksStore } from 'src/modules/networks/networks-store.client';
import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.client';
import type { IncomingTransaction } from 'src/modules/ethereum/types/IncomingTransaction';
import type { NftPosition } from 'src/modules/zerion-api/requests/wallet-get-nft-positions';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import type { MultichainTransaction } from 'src/shared/types/MultichainTransaction';
import { toMultichainTransaction } from 'src/shared/types/Quote';
import { isEthereumAddress } from 'src/shared/isEthereumAddress';
import { getAddressType } from 'src/shared/wallet/classifiers';
import { isMatchForEcosystem } from 'src/shared/wallet/shared';
import { isReadonlyAccount } from 'src/shared/types/validators';
import { ReadonlySignButton } from 'src/ui/components/HoldToSignButton';
import { NavigationTitle } from 'src/ui/components/NavigationTitle/NavigationTitle';
import { PageBottom } from 'src/ui/components/PageBottom';
import { PageColumn } from 'src/ui/components/PageColumn/PageColumn';
import { PageTop } from 'src/ui/components/PageTop/PageTop';
import { TransactionWarning, UnverifiedWarning } from 'src/ui/components/PreSignWarning';
import { QueueAbortError, signUntilFirstBroadcast } from 'src/ui/components/TransactionSigner';
import { useUnknownReceiverGate } from 'src/ui/components/UnknownReceiverDialog';
import { resolveTokenValue } from 'src/ui/components/AmountInput/inputKind';
import { applyConfiguration } from 'src/ui/pages/SendTransaction/TransactionConfiguration/applyConfiguration';
import { walletPort } from 'src/ui/shared/channels';
import { ErrorMessage } from 'src/ui/shared/error-display/ErrorMessage';
import { toConfiguration } from 'src/ui/shared/forms/networkFeeConfiguration';
import { useGasPrices } from 'src/ui/shared/requests/useGasPrices';
import { queryClient } from 'src/ui/shared/requests/queryClient';
import { useAddressParams } from 'src/ui/shared/user-address/useAddressParams';
import { usePreferences } from 'src/ui/features/preferences/usePreferences';
import { getError } from 'src/shared/errors/getErrorBase';
import { AssetSelectorDialog } from './PositionSelector/AssetSelectorDialog';
import { CustomDataField } from './CustomDataField';
import { InputNftPosition } from './InputNftPosition';
import { InputPosition } from './InputPosition';
import { NftPreview } from './NftPreview';
import { ReceiverAddressSelector } from './ReceiverAddressSelector';
import { SendButton } from './SendButton';
import { SendDetails } from './SendDetails';
import { SendFormSkeleton } from './SendFormSkeleton';
import { SendTopUpCTA } from './SendTopUpCTA';
import { exceedsBalance } from './exceedsBalance';
import { resolveSendSlot } from './resolveSendSlot';
import { resolveSendTopUpTarget } from './resolveSendTopUpTarget';
import { isAmountEditPending } from './shared/amountEditPending';
import { isNftAmountEditable } from './shared/nftRequestAmount';
import { updateRecentAddresses } from './shared/updateRecentAddresses';
import { resolveSendTransactionWarning } from './TransactionWarning';
import { useFormState } from './useFormState';
import { useInputPosition } from './useInputPosition';
import { useSendTransaction } from './useSendTransaction';
import * as styles from './SendForm2.module.css';

const clearedInputs = {
  inputAmount: undefined,
  nftAmount: undefined,
  data: undefined,
  nonce: undefined,
  networkFeeSpeed: undefined,
  maxFee: undefined,
  maxPriorityFee: undefined,
  gasPrice: undefined,
  gasLimit: undefined,
};

function SendForm({ address }: { address: string }) {
  const { currency } = useCurrency();
  const positionsQuery = useQuery({
    queryKey: ['send/positions', address, currency],
    queryFn: async () => (await ZerionAPI.walletGetSimplePositions({ address, currency })).data,
    refetchInterval: 20000,
  });
  const networksQuery = useQuery({
    queryKey: ['send/networks'],
    queryFn: async () => (await getNetworksStore()).load(),
  });
  const positions = useMemo(
    () => positionsQuery.data?.filter((item) => !item.amount.encrypted) ?? [],
    [positionsQuery.data],
  );
  const networks = networksQuery.data;
  const availableNetworks = useMemo(
    () => networks ?? new Networks({ networks: [], ethereumChainConfigs: [], visitedChains: [] }),
    [networks],
  );
  const [formState, handleChange, setFormState, selectFungible, selectNft] = useFormState({
    address,
    positions,
  });
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [tokensNetwork, setTokensNetwork] = useState<string | null>(null);
  const [nftsNetwork, setNftsNetwork] = useState<string | null>(null);
  const [amountDraft, setAmountDraft] = useState<string | null>(null);
  const [simulation, setSimulation] = useState<unknown | null>(null);
  const [simulated, setSimulated] = useState(false);
  const nftMode = Boolean(formState.nftId);
  const { preferences, setPreferences } = usePreferences();
  const recipientMismatch = useMemo(() => {
    if (!formState.to) return null;
    try {
      const receiver = getAddressType(formState.to);
      if (isMatchForEcosystem(address, receiver)) return null;
      return receiver === 'evm'
        ? 'Recipient is on Ethereum, but the sending wallet is on Solana.'
        : 'Recipient is on Solana, but the sending wallet is on Ethereum.';
    } catch {
      return null;
    }
  }, [address, formState.to]);
  const { position } = useInputPosition({
    address,
    formState,
    positions,
    networks: availableNetworks,
  });
  const network = formState.inputChain && networks
    ? networks.getByNetworkId(createChain(formState.inputChain)) ?? null
    : null;
  const nftQuery = useQuery({
    enabled: nftMode,
    queryKey: ['send/nft', address, currency, formState.nftId],
    queryFn: async () => {
      const response = await ZerionAPI.walletGetNftPositions({ addresses: [address], currency, limit: 50 }) as { data: NftPosition[] };
      return response.data.find((item) => item.nft.id === formState.nftId) ?? null;
    },
  });
  const nftPosition = nftQuery.data ?? null;
  const tokenAmount = useMemo(
    () => formState.inputAmount
      ? resolveTokenValue(
          formState.inputAmount,
          formState.inputKind ?? 'token',
          position?.fungible.meta.price ?? null,
        )
      : null,
    [formState.inputAmount, formState.inputKind, position?.fungible.meta.price],
  );
  const amount = nftMode ? formState.nftAmount ?? '1' : tokenAmount;
  const debouncedAmount = nftMode ? formState.nftAmount : formState.inputAmount;
  const overBalance = exceedsBalance({
    formState,
    inputPrice: position?.fungible.meta.price ?? null,
    balanceQuantity: nftMode ? nftPosition?.amount.quantity ?? null : position?.amount.quantity ?? null,
  });
  const prepared = useSendTransaction({
    address,
    formState,
    position,
    resolvedInputAmount: amount,
    network,
    exceedsBalance: overBalance,
    amountEditPending: isAmountEditPending(amountDraft, debouncedAmount),
    nftAmountEditable: isNftAmountEditable(nftPosition),
    enabled: !recipientMismatch,
  });
  const quote = prepared.data?.sendQuote ?? null;
  const configuration = useMemo(() => toConfiguration(formState), [formState]);
  const gasPrices = useGasPrices(formState.inputChain ? createChain(formState.inputChain) : null, {
    refetchInterval: 20000,
  }).data;
  const transaction = useMemo<MultichainTransaction | null>(() => {
    const raw = quote?.transactionSwap;
    if (!raw) return null;
    const value = toMultichainTransaction(raw);
    if (!value.evm || !formState.networkFeeSpeed || !gasPrices) return value;
    return { evm: applyConfiguration(value.evm as IncomingTransaction, configuration, gasPrices) };
  }, [configuration, formState.networkFeeSpeed, gasPrices, quote]);
  const warning = resolveSendTransactionWarning({
    simulationResult: simulation,
    backendError: prepared.data?.error,
    assetSymbol: position?.fungible.symbol,
    nativeAssetSymbol: network?.baseAsset?.symbol,
  });
  const slot = resolveSendSlot(
    prepared.data ? { error: prepared.data.error, networkFee: quote?.networkFee ?? null } : null,
    {
      assetSymbol: position?.fungible.symbol ?? null,
      nativeAssetSymbol: network?.baseAsset?.symbol ?? null,
    },
  );
  const wallet = useQuery({
    queryKey: ['wallet/uiGetCurrentWallet'],
    queryFn: () => walletPort.request('uiGetCurrentWallet') as Promise<ExternallyOwnedAccount>,
  }).data;
  const signer = useMutation({
    mutationFn: async () => {
      if (!wallet || !transaction || !network || !formState.to || !formState.inputChain) {
        throw new Error('Send transaction is incomplete');
      }
      await signUntilFirstBroadcast(
        [{
          kind: 'send',
          params: {
            transaction,
            chain: formState.inputChain,
            initiator: INTERNAL_ORIGIN,
            clientScope: 'Send',
            feeValueCommon: quote?.networkFee?.amount?.quantity ?? null,
            feeSpeed: configuration.networkFee.speed,
            addressAction: null,
            warningWasShown: Boolean(warning.warning),
            outputAmountColor: 'grey',
          },
          toaster: {
            kind: 'send',
            token: {
              symbol: nftPosition?.nft.name ?? position?.fungible.symbol ?? 'NFT',
              iconUrl: nftPosition?.nft.previewUrl ?? position?.fungible.iconUrl ?? null,
            },
            chain: { iconUrl: network.iconUrl ?? null },
            recipient: { address: formState.to },
            explorerUrlTemplate: network.explorer?.txUrl ?? null,
            isNft: nftMode,
          },
        }],
        { wallet, holdToSign: false, bluetoothSupportEnabled: null },
        { resolveWhenQueuedBehind: true },
      );
      if (preferences) {
        setPreferences({
          recentAddresses: updateRecentAddresses(formState.to, preferences.recentAddresses),
        });
      }
      setFormState((old) => ({ ...old, ...clearedInputs }));
      queryClient.invalidateQueries(['transactionGetSend']);
    },
  });
  const receiverGate = useUnknownReceiverGate({
    senderAddress: address,
    to: formState.to,
    network,
    warning: warning.warning,
    sign: () => signer.mutate(),
    onIntercept: () => setSimulated(true),
  });
  const resetSigner = signer.reset;

  useEffect(() => {
    setAmountDraft(null);
    setSimulation(null);
    setSimulated(false);
    resetSigner();
  }, [
    formState.inputAmount,
    formState.inputKind,
    formState.nftAmount,
    formState.to,
    formState.inputChain,
    formState.inputFungibleId,
    formState.nftId,
    formState.data,
    formState.nonce,
    formState.networkFeeSpeed,
    formState.gasLimit,
    formState.gasPrice,
    formState.maxFee,
    formState.maxPriorityFee,
    resetSigner,
  ]);

  if (!networks || positionsQuery.isLoading || networksQuery.isLoading) return <SendFormSkeleton />;
  if (positionsQuery.isError || networksQuery.isError) {
    return <ErrorMessage error={getError(positionsQuery.error ?? networksQuery.error)} hardwareError={null} />;
  }

  const completeSimulation = (result: unknown, checked: MultichainTransaction) => {
    if (checked !== transaction) return;
    setSimulation(result);
    const resolved = resolveSendTransactionWarning({
      simulationResult: result,
      backendError: prepared.data?.error,
      assetSymbol: position?.fungible.symbol,
      nativeAssetSymbol: network?.baseAsset?.symbol,
    });
    if (resolved.blocksAutoSign) setSimulated(true);
    else receiverGate.guardedSign(result);
  };
  const cancel = () => {
    setFormState((old) => ({ ...old, ...clearedInputs }));
    setSimulation(null);
    setSimulated(false);
    queryClient.invalidateQueries(['transactionGetSend']);
  };

  return <>
    <PageColumn>
      <NavigationTitle title="Send" />
      <PageTop />
      <ReceiverAddressSelector formState={formState} onChange={handleChange} senderAddress={address} />
      {recipientMismatch ? <div role="alert">{recipientMismatch}</div> : null}
      {nftMode ? <>
        <InputNftPosition formState={formState} onChange={handleChange} nftPosition={nftPosition} onOpenSelector={() => setSelectorOpen(true)} onAmountDraft={setAmountDraft} />
        <NftPreview position={nftPosition} isLoading={nftQuery.isLoading} />
      </> : <InputPosition formState={formState} onChange={handleChange} position={position} resolvedInputAmount={amount} onOpenSelector={() => setSelectorOpen(true)} onAmountDraft={setAmountDraft} />}
      {preferences?.configurableTransactionData && isEthereumAddress(address) && !nftMode ? <CustomDataField value={formState.data ?? null} onChange={(value) => handleChange('data', value)} /> : null}
      <label>Fee speed
        <select value={formState.networkFeeSpeed ?? 'fast'} onChange={(event) => handleChange('networkFeeSpeed', event.currentTarget.value === 'fast' ? undefined : event.currentTarget.value as 'average' | 'custom')}>
          <option value="fast">Fast</option>
          <option value="average">Average</option>
          <option value="custom">Custom</option>
        </select>
      </label>
      {formState.networkFeeSpeed === 'custom' ? <>
        <label>Gas limit <input inputMode="numeric" value={formState.gasLimit ?? ''} onChange={(event) => handleChange('gasLimit', event.currentTarget.value || undefined)} /></label>
        <label>Max fee (Gwei) <input inputMode="decimal" value={formState.maxFee ?? ''} onChange={(event) => handleChange('maxFee', event.currentTarget.value || undefined)} /></label>
        <label>Priority fee (Gwei) <input inputMode="decimal" value={formState.maxPriorityFee ?? ''} onChange={(event) => handleChange('maxPriorityFee', event.currentTarget.value || undefined)} /></label>
      </> : null}
      {slot.details ? <SendDetails inputChain={formState.inputChain} networks={networks} sendQuote={quote} displayedNetworkFee={quote?.networkFee ?? null} hasNetworkFeeOverride={Boolean(formState.networkFeeSpeed)} network={network} evmTx={transaction?.evm ?? null} address={address} gasPrices={gasPrices ?? null} configuration={configuration} onConfigurationChange={() => undefined} userNonce={formState.nonce ?? null} onNonceChange={(value) => handleChange('nonce', value ?? undefined)} isLoading={prepared.isLoading} receivedAmount={prepared.data?.inputAmount} typedAmount={amount} tokenSymbol={position?.fungible.symbol} /> : null}
      <TransactionWarning warning={warning.warning} />
      {warning.unverified ? <UnverifiedWarning /> : null}
      <AssetSelectorDialog open={selectorOpen} onClose={() => setSelectorOpen(false)} defaultMode={nftMode ? 'nfts' : 'tokens'} address={address} positions={positions} networks={networks} nftChainsDistribution={{}} isPortfolioLoading={false} selectedNftId={formState.nftId ?? null} defaultTokensNetwork={tokensNetwork} defaultNftsNetwork={nftsNetwork} onTokensNetworkChange={setTokensNetwork} onNftsNetworkChange={setNftsNetwork} onSelectFungible={selectFungible} onSelectNft={selectNft} />
      {receiverGate.dialog}
    </PageColumn>
    <div className={styles.absoluteFooter}>
      {signer.isError && !(signer.error instanceof QueueAbortError) ? <ErrorMessage error={getError(signer.error)} hardwareError={null} /> : null}
      {wallet && isReadonlyAccount(wallet) ? <ReadonlySignButton wallet={wallet} /> : slot.button === 'top-up' && wallet ? <SendTopUpCTA wallet={wallet} depositTarget={resolveSendTopUpTarget({ error: prepared.data?.error ?? null, formState, baseAssetId: network?.baseAsset?.id ?? null })} /> : <SendButton address={address} formState={formState} transaction={transaction} simulated={simulated} signing={signer.isLoading} isPreparingTransaction={prepared.isLoading} slotButton={slot.button} exceedsBalance={overBalance} onSimulationCompleted={completeSimulation} onSign={() => receiverGate.guardedSign(simulation)} onCancel={cancel} dangerTitle={warning.dangerTitle ?? undefined} />}
      <PageBottom />
    </div>
  </>;
}

export function SendForm2() {
  const { singleAddress, ready } = useAddressParams();
  return ready ? <SendForm address={singleAddress} /> : <SendFormSkeleton />;
}

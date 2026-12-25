import React, { useCallback, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { CustomConfiguration } from 'src/shared/types/TransactionConfiguration';
import {
  getActionApproval,
  type AnyAddressAction,
} from 'src/modules/ethereum/transactions/addressAction';
import type {
  IncomingTransaction,
  IncomingTransactionWithChainId,
} from 'src/modules/ethereum/types/IncomingTransaction';
import { useNetworks } from 'src/modules/networks/useNetworks';
import { PageColumn } from 'src/ui/components/PageColumn';
import { PageTop } from 'src/ui/components/PageTop';
import { walletPort, windowPort } from 'src/ui/shared/channels';
import { CircleSpinner } from 'src/ui/ui-kit/CircleSpinner';
import { Spacer } from 'src/ui/ui-kit/Spacer';
import { UIText } from 'src/ui/ui-kit/UIText';
import { VStack } from 'src/ui/ui-kit/VStack';
import { useBackgroundKind } from 'src/ui/components/Background';
import { WarningIcon } from 'src/ui/components/WarningIcon';
import { PageStickyFooter } from 'src/ui/components/PageStickyFooter';
import type { Chain } from 'src/modules/networks/Chain';
import { createChain } from 'src/modules/networks/Chain';
import {
  estimateGas,
  hasGasEstimation,
  prepareGasAndNetworkFee,
} from 'src/modules/ethereum/transactions/fetchAndAssignGasPrice';
import { ErrorBoundary } from 'src/ui/components/ErrorBoundary';
import { invariant } from 'src/shared/invariant';
import { HStack } from 'src/ui/ui-kit/HStack';
import { WalletAvatar } from 'src/ui/components/WalletAvatar';
import { Button } from 'src/ui/ui-kit/Button';
import { focusNode } from 'src/ui/shared/focusNode';
import { useAddressParams } from 'src/ui/shared/user-address/useAddressParams';
import { WalletDisplayName } from 'src/ui/components/WalletDisplayName';
import { getNetworksStore } from 'src/modules/networks/networks-store.client';
import type { PartiallyRequired } from 'src/shared/type-utils/PartiallyRequired';
import { useGasPrices } from 'src/ui/shared/requests/useGasPrices';
import { setURLSearchParams } from 'src/ui/shared/setURLSearchParams';
import { AddressActionDetails } from 'src/ui/components/address-action/AddressActionDetails';
import { PageBottom } from 'src/ui/components/PageBottom';
import type { Networks } from 'src/modules/networks/Networks';
import type { TransactionAction } from 'src/modules/ethereum/transactions/describeTransaction';
import { describeTransaction } from 'src/modules/ethereum/transactions/describeTransaction';
import { AllowanceView } from 'src/ui/components/AllowanceView';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import { useEvent } from 'src/ui/shared/useEvent';
import { emitter } from 'src/ui/shared/events';
import { toNetworkFeeAnalyticsLevel } from 'src/shared/types/network-fee-events';
import { NavigationTitle } from 'src/ui/components/NavigationTitle';
import {
  SignTransactionButton,
  type SendTxBtnHandle,
} from 'src/ui/components/SignTransactionButton';
import { DelayedRender } from 'src/ui/components/DelayedRender';
import { CenteredDialog } from 'src/ui/ui-kit/ModalDialogs/CenteredDialog';
import { DialogTitle } from 'src/ui/ui-kit/ModalDialogs/DialogTitle';
import { TextLink } from 'src/ui/ui-kit/TextLink';
import { normalizeChainId } from 'src/shared/normalizeChainId';
import type { NetworksSource } from 'src/modules/zerion-api/shared';
import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.client';
import type { ChainGasPrice } from 'src/modules/ethereum/transactions/gasPrices/types';
import { hasNetworkFee } from 'src/modules/ethereum/transactions/gasPrices/hasNetworkFee';
import { uiGetBestKnownTransactionCount } from 'src/modules/ethereum/transactions/getBestKnownTransactionCount/uiGetBestKnownTransactionCount';
import { resolveChainId } from 'src/modules/ethereum/transactions/resolveChainId';
import { normalizeTransactionChainId } from 'src/modules/ethereum/transactions/normalizeTransactionChainId';
import { usePreferences } from 'src/ui/features/preferences';
import {
  adjustedCheckEligibility,
  fetchAndAssignPaymaster,
} from 'src/modules/ethereum/account-abstraction/fetchAndAssignPaymaster';
import { useCurrency } from 'src/modules/currency/useCurrency';
import { RenderArea } from 'src/shared/react-area';
import { wait } from 'src/shared/wait';
import { assertProp } from 'src/shared/assert-property';
import { getGas } from 'src/modules/ethereum/transactions/getGas';
import {
  getBaseFee,
  getConfigurationEffectiveGasPrice,
} from 'src/ui/components/NetworkFeeDialog2/getNetworkFeeForSpeed';
import { getFeeProvenance } from 'src/modules/ethereum/transactions/gasPrices/provenance';
import { valueToHex } from 'src/shared/units/valueToHex';
import { useStaleTime } from 'src/ui/shared/useStaleTime';
import type { useInterpretTxBasedOnEligibility } from 'src/ui/shared/requests/uiInterpretTransaction';
import { interpretTxBasedOnEligibility } from 'src/ui/shared/requests/uiInterpretTransaction';
import type { SignTransactionResult } from 'src/shared/types/SignTransactionResult';
import { whiteBackgroundKind } from 'src/ui/components/Background/Background';
import type { StringBase64 } from 'src/shared/types/StringBase64';
import {
  hasCriticalWarning,
  InterpretationSecurityCheck,
  SecurityStatusBackground,
} from 'src/ui/shared/security-check';
import ScrollIcon from 'jsx:src/ui/assets/scroll.svg';
import ArrowDownIcon from 'jsx:src/ui/assets/caret-down-filled.svg';
import { RequestInitiator } from 'src/ui/components/RequestInitiator';
import { SiteFaviconImg } from 'src/ui/components/SiteFaviconImg';
import { NetworkId } from 'src/modules/networks/NetworkId';
import { getError } from 'src/shared/errors/getErrorBase';
import { ErrorMessage } from 'src/ui/shared/error-display/ErrorMessage';
import { baseToCommon, commonToBase } from 'src/shared/units/convert';
import type { InterpretResponse } from 'src/modules/zerion-api/requests/wallet-simulate-transaction';
import { getDecimals } from 'src/modules/networks/asset';
import { UNLIMITED_APPROVAL_AMOUNT } from 'src/modules/ethereum/constants';
import { getHardwareError } from '@zeriontech/hardware-wallet-connection';
import { useGlobalPreferences } from 'src/ui/features/preferences/usePreferences';
import { useNetworkFeePreference } from 'src/ui/shared/useNetworkFeePreference';
import { equal } from 'src/modules/fast-deep-equal';
import type { PopoverToastHandle } from '../Settings/PopoverToast';
import { PopoverToast } from '../Settings/PopoverToast';
import { TransactionConfiguration } from './TransactionConfiguration';
import { applyDappMaxFee } from './applyDappMaxFee';
import {
  DEFAULT_CONFIGURATION,
  applyConfiguration,
} from './TransactionConfiguration/applyConfiguration';
import { TransactionAdvancedView } from './TransactionAdvancedView';
import { TransactionWarnings } from './TransactionWarnings';
import {
  getInterpretQueryKey,
  isInterpretationLoading,
  isInterpretQueryEnabled,
} from './interpretQuery';
import { AddressActionNetworkFee } from './TransactionConfiguration/TransactionConfiguration';

async function configureTransactionToSign<T extends IncomingTransaction>(
  transaction: T,
  {
    transactionAction,
    allowanceQuantityBase,
    chain,
    networks,
    from,
    configuration,
    chainGasPrices,
    requireNonce,
  }: {
    transactionAction: TransactionAction;
    allowanceQuantityBase: string | null;
    chain: Chain;
    networks: Networks;
    from: string;
    configuration: CustomConfiguration;
    chainGasPrices: ChainGasPrice | null;
    requireNonce: boolean;
  },
): Promise<PartiallyRequired<T, 'chainId' | 'from'>> {
  let tx = { ...transaction } as T | IncomingTransaction;

  const chainId = transaction.chainId || networks.getChainId(chain);
  invariant(chainId, 'Could not resolve chainId for tx to sign');
  tx.chainId = chainId;

  if (transactionAction.type === 'approve' && allowanceQuantityBase) {
    tx = await walletPort.request('createApprovalTransaction', {
      chain: chain.toString(),
      contractAddress: transactionAction.contractAddress,
      allowanceQuantityBase,
      spender: transactionAction.spenderAddress,
    });
    tx.from = from;
    const gas = await estimateGas(tx, networks);
    tx.gasLimit = gas;
  }

  if (tx.value == null) {
    tx.value = '0x0';
  }

  if (requireNonce && tx.nonce == null) {
    const network = networks.getByNetworkId(chain);
    invariant(network, `Network not found for ${chain.toString}`);
    const { value: nonce } = await uiGetBestKnownTransactionCount({
      address: tx.from || from,
      network,
      defaultBlock: 'pending',
    });
    tx = { ...tx, nonce };
  }

  tx = applyDappMaxFee(
    applyConfiguration(tx, configuration, chainGasPrices),
    transaction.maxFeePerGas,
    configuration.networkFee.speed,
  );

  return tx as PartiallyRequired<T, 'chainId' | 'from'>;
}

async function resolveChain(
  transaction: IncomingTransaction,
  currentChain: Chain,
): Promise<PartiallyRequired<IncomingTransaction, 'chainId'>> {
  const networksStore = await getNetworksStore();
  const txChainId = normalizeTransactionChainId(transaction);
  if (txChainId) {
    await networksStore.loadNetworksByChainId(txChainId); // side-effect: load this network into networks store
    return { ...transaction, chainId: txChainId };
  } else {
    const chain = currentChain.toString();
    const networks = await networksStore.load({ chains: [chain] }); // side-effect: load this network into networks store
    const chainId = networks.getChainId(currentChain);
    invariant(chainId, 'chainId should exist for resolving transaction');
    return { ...transaction, chainId };
  }
}

async function resolveGasAndFee(
  transaction: IncomingTransactionWithChainId,
  { source }: { source: NetworksSource },
) {
  const chainId = resolveChainId(transaction);
  const networksStore = await getNetworksStore();
  const networks = await networksStore.loadNetworksByChainId(chainId);
  return await prepareGasAndNetworkFee(transaction, networks, {
    source,
    apiClient: ZerionAPI,
  });
}

function usePreparedTx(transaction: IncomingTransaction, origin: string) {
  /**
   * We _cannot_ proceed without resolving chain id,
   * but we _can_ proceed without resolving network fee.
   * This is why one query uses suspense: true and another suspense: false
   */
  const resolveChainQuery = useQuery({
    queryKey: ['resolveChain', transaction, origin],
    queryFn: async () => {
      const currentChain = await walletPort.request('requestChainForOrigin', {
        origin,
        standard: 'evm',
      });
      return resolveChain(transaction, createChain(currentChain));
    },
  });
  const withChainId = resolveChainQuery.data;
  const { preferences } = usePreferences();
  const source = preferences?.testnetMode?.on ? 'testnet' : 'mainnet';
  const resolveGasQuery = useQuery({
    queryKey: ['resolveGasAndFee', withChainId, source],
    queryFn: async () => (withChainId ? resolveGasAndFee(withChainId, { source }) : null),
    enabled: Boolean(withChainId),
    useErrorBoundary: true,
    suspense: false,
  });
  return {
    /** popuLATERtrasaction - it's partially populated now and will get more data later :D */
    populatedTransaction: resolveGasQuery.data?.transaction || withChainId || null,
    /** Raw expected gas units the fee is priced on (WLT-2743); null until resolved. */
    expectedGas: resolveGasQuery.data?.expectedGas ?? null,
    isPrepared: resolveGasQuery.isFetched,
  };
}

enum View {
  default = 'default',
  customAllowance = 'customAllowance',
}

function TransactionDefaultView({
  networks,
  chain,
  origin,
  wallet,
  addressAction,
  allowanceQuantityCommon,
  customAllowanceQuantityBase,
  interpretation,
  interpretQuery,
  populatedTransaction,
  configuration,
  onConfigurationChange,
  paymasterEligible,
  paymasterPossible,
  paymasterWaiting,
  onOpenAdvancedView,
  onFeeValueCommonReady,
  onFeeValueFiatReady,
  expectedGas,
}: {
  networks: Networks;
  chain: Chain;
  origin: string;
  wallet: ExternallyOwnedAccount;
  /** `null` when the transaction could not be interpreted */
  addressAction: AnyAddressAction | null;
  allowanceQuantityCommon: string | null;
  customAllowanceQuantityBase: string | null;
  interpretation: InterpretResponse | null | undefined;
  interpretQuery: {
    isInitialLoading: boolean;
    isError: boolean;
  };
  populatedTransaction: IncomingTransactionWithChainId;
  configuration: CustomConfiguration;
  onConfigurationChange: (value: CustomConfiguration) => void;
  paymasterEligible: boolean;
  paymasterPossible: boolean;
  paymasterWaiting: boolean;
  onOpenAdvancedView: () => void;
  onFeeValueCommonReady: (value: string) => void;
  onFeeValueFiatReady: (value: number | null) => void;
  expectedGas: number | null;
}) {
  const { singleAddress } = useAddressParams();
  const [params] = useSearchParams();

  const allowanceViewHref = useMemo(
    () => `?${setURLSearchParams(params, { view: View.customAllowance })}`,
    [params],
  );

  const network = networks.getByNetworkId(chain);
  invariant(network, 'Network should be known to show transaction details');

  return (
    <>
      <SecurityStatusBackground />
      <PageTop />
      <VStack gap={8}>
        <VStack
          gap={8}
          style={{
            justifyItems: 'center',
            paddingBlock: 24,
            border: '1px solid var(--neutral-200)',
            backgroundColor: 'var(--light-background-transparent)',
            backdropFilter: 'blur(16px)',
            borderRadius: 12,
          }}
        >
          <SiteFaviconImg
            size={64}
            style={{ borderRadius: 16 }}
            url={origin}
            alt={`Logo for ${origin}`}
          />
          <UIText kind="headline/h2">
            {addressAction?.type.displayValue ?? 'Sign Transaction'}
          </UIText>
          <UIText kind="small/accent" color="var(--neutral-500)">
            <RequestInitiator origin={origin} />
          </UIText>
          <HStack gap={8} alignItems="center">
            <WalletAvatar address={wallet.address} size={20} active={false} borderRadius={6} />
            <UIText kind="small/regular">
              <WalletDisplayName wallet={wallet} />
            </UIText>
          </HStack>
        </VStack>
        {addressAction ? (
          <VStack
            gap={4}
            style={{
              ['--surface-background-color' as string]: 'var(--neutral-100)',
            }}
          >
            <AddressActionDetails
              address={wallet.address}
              addressAction={addressAction}
              network={network}
              allowanceQuantityCommon={allowanceQuantityCommon}
              customAllowanceQuantityBase={customAllowanceQuantityBase}
              showApplicationLine={true}
              singleAssetElementEnd={
                allowanceQuantityCommon && addressAction.type.value === 'approve' ? (
                  <UIText
                    as={TextLink}
                    kind="small/accent"
                    style={{ color: 'var(--primary)' }}
                    to={allowanceViewHref}
                  >
                    Edit
                  </UIText>
                ) : null
              }
            />
          </VStack>
        ) : null}
        <HStack gap={8} style={{ gridTemplateColumns: '1fr 1fr' }}>
          <InterpretationSecurityCheck
            interpretation={interpretation}
            interpretQuery={interpretQuery}
          />
          <Button
            kind="regular"
            onClick={onOpenAdvancedView}
            size={44}
            className="parent-hover"
            style={{
              textAlign: 'start',
              borderRadius: 100,
              ['--parent-content-color' as string]: 'var(--neutral-500)',
              ['--parent-hovered-content-color' as string]: 'var(--black)',
            }}
          >
            <HStack gap={0} alignItems="center" justifyContent="center">
              <ScrollIcon />
              <span>Details</span>
              <ArrowDownIcon className="content-hover" style={{ width: 24, height: 24 }} />
            </HStack>
          </Button>
        </HStack>
      </VStack>
      <Spacer height={16} />
      {populatedTransaction && hasGasEstimation(populatedTransaction) ? (
        <>
          <ErrorBoundary renderError={() => null}>
            <React.Suspense fallback={null}>
              <TransactionWarnings
                address={singleAddress}
                addressAction={addressAction}
                transaction={populatedTransaction}
                network={network}
                networkFeeConfiguration={configuration.networkFee}
                paymasterEligible={paymasterEligible}
              />
              <Spacer height={16} />
            </React.Suspense>
          </ErrorBoundary>
          <div style={{ marginTop: 'auto' }}>
            <ErrorBoundary
              renderError={() => (
                <UIText kind="body/regular">
                  <span style={{ display: 'inline-block' }}>
                    <WarningIcon />
                  </span>{' '}
                  Failed to load network fee
                </UIText>
              )}
            >
              {hasNetworkFee(populatedTransaction) ? (
                <React.Suspense
                  fallback={
                    <div style={{ display: 'flex', justifyContent: 'end' }}>
                      <CircleSpinner />
                    </div>
                  }
                >
                  <TransactionConfiguration
                    transaction={populatedTransaction}
                    from={wallet.address}
                    chain={chain}
                    onFeeValueCommonReady={onFeeValueCommonReady}
                    onFeeValueFiatReady={onFeeValueFiatReady}
                    configuration={configuration}
                    onConfigurationChange={onConfigurationChange}
                    paymasterEligible={paymasterEligible}
                    paymasterPossible={paymasterPossible}
                    paymasterWaiting={paymasterWaiting}
                    interactiveNetworkFee={true}
                    expectedGas={expectedGas}
                  />
                </React.Suspense>
              ) : null}
            </ErrorBoundary>
          </div>
        </>
      ) : (
        <DelayedRender delay={2000}>
          <div style={{ display: 'flex', justifyContent: 'end' }}>
            <CircleSpinner />
          </div>
        </DelayedRender>
      )}
    </>
  );
}

function SendTransactionContent({
  populatedTransaction,
  isPrepared,
  expectedGas,
  origin,
  clientScope,
  wallet,
  networks,
  chain,
}: {
  populatedTransaction: IncomingTransactionWithChainId;
  isPrepared: boolean;
  expectedGas: number | null;
  origin: string;
  clientScope: string | null;
  wallet: ExternallyOwnedAccount;
  chain: Chain;
  networks: Networks;
}) {
  useBackgroundKind(whiteBackgroundKind);
  const [params] = useSearchParams();
  const { currency } = useCurrency();
  const navigate = useNavigate();
  const { singleAddress } = useAddressParams();
  const { preferences } = usePreferences();
  const { globalPreferences } = useGlobalPreferences();
  const { savedNetworkFee, saveNetworkFee } = useNetworkFeePreference(chain.toString());
  const [configuration, setConfiguration] = useState<CustomConfiguration>(() =>
    savedNetworkFee
      ? { ...DEFAULT_CONFIGURATION, networkFee: savedNetworkFee }
      : DEFAULT_CONFIGURATION,
  );
  const handleConfigurationChange = useEvent((value: CustomConfiguration) => {
    const previousSpeed = configuration.networkFee.speed;
    const nextSpeed = value.networkFee.speed;
    if (!equal(value.networkFee, configuration.networkFee)) {
      if (nextSpeed !== previousSpeed) {
        emitter.emit('networkFeeLevelChanged', {
          level: toNetworkFeeAnalyticsLevel(nextSpeed),
          chain: chain.toString(),
          flow: 'dapp',
        });
      }
      saveNetworkFee(value.networkFee);
    }
    setConfiguration(value);
  });
  const { data: chainGasPrices, ...gasPricesQuery } = useGasPrices(chain);
  const toastRef = useRef<PopoverToastHandle>(null);

  const transactionAction = describeTransaction(populatedTransaction, {
    networks,
    chain,
  });

  const [allowanceQuantityBase, setAllowanceQuantityBase] = useState('');

  const configureTransactionToBeSigned = useEvent(
    async (transaction: IncomingTransaction, { requireNonce }: { requireNonce: boolean }) =>
      configureTransactionToSign(transaction, {
        chainGasPrices: chainGasPrices || null,
        configuration,
        allowanceQuantityBase,
        chain,
        from: singleAddress,
        networks,
        transactionAction,
        requireNonce,
      }),
  );

  const USE_PAYMASTER_FEATURE = true;

  const network = networks.getByNetworkId(chain) || null;
  const source = preferences?.testnetMode?.on ? 'testnet' : 'mainnet';

  const paymasterPossible =
    USE_PAYMASTER_FEATURE && Boolean(network?.flags.supportsSponsoredTransactions);

  const eligibilityQuery = useQuery({
    // transaction gas type may change when gasPrices responds, so we should wait
    // to avoid inconsistency between paymasterCheckEligibility and getPaymasterParams calls
    enabled: paymasterPossible && gasPricesQuery.isFetched && isPrepared,
    suspense: false,
    staleTime: 120000,
    retry: 1,
    queryKey: ['paymaster/check-eligibility', populatedTransaction, source],
    queryFn: async () => {
      const tx = await configureTransactionToBeSigned(populatedTransaction, {
        requireNonce: true,
      });
      assertProp(tx, 'nonce');
      assertProp(tx, 'to');
      /** assume only EIP-1559 tx to be eligible */
      assertProp(tx, 'maxFeePerGas');
      assertProp(tx, 'maxPriorityFeePerGas');

      const gas = getGas(tx);
      invariant(gas, 'gasLimit missing');
      return adjustedCheckEligibility(
        { ...tx, gas: valueToHex(gas) },
        { source, apiClient: ZerionAPI },
      );
    },
  });

  const paymasterEligible = Boolean(eligibilityQuery.data?.data?.eligible);
  const { isStale } = useStaleTime(eligibilityQuery.isLoading, 2000);
  /** avoid a flash between network fee and "free" label, but not wait too long */
  const paymasterWaiting = paymasterPossible && eligibilityQuery.isLoading && !isStale;

  const gasPricesReady = Boolean(chainGasPrices);
  const { isStale: isStaleGasPricesValue } = useStaleTime(gasPricesReady, 2000);
  /**
   * We want to wait for chainGasPrices before making the interpret request
   * (to avoid making two requests for most cases)
   * but if chainGasPrices doesn't respond for too long (~2s), then we want
   * to make the interpret request anyway
   */
  const isWaitingForGasrices = !gasPricesReady && !isStaleGasPricesValue;

  const supportsSimulations = Boolean(network?.flags.supportsSimulations);

  const interpretQuery = useQuery({
    enabled: isInterpretQueryEnabled({
      supportsSimulations,
      isWaitingForGasPrices: isWaitingForGasrices,
      isPrepared,
    }),
    // Failing to keepPreviousData currently may break AllowanceView
    // component because we will pass a nullish requestedAllowanceQuantityBase during refetch
    keepPreviousData: true,
    suspense: false,
    // networks is left out of the key on purpose: its content follows `chain`
    // eslint-disable-next-line @tanstack/query/exhaustive-deps
    queryKey: getInterpretQueryKey({
      populatedTransaction,
      chainGasPrices,
      configuration,
      allowanceQuantityBase,
      chain,
      singleAddress,
      transactionAction,
      currency,
      source,
      eligible: eligibilityQuery.data?.data.eligible,
      eligibilityStatus: eligibilityQuery.status,
      origin,
      walletAddress: wallet.address,
    }),
    queryFn: async () => {
      const configuredTx = await configureTransactionToSign(populatedTransaction, {
        chainGasPrices: chainGasPrices || null,
        configuration,
        allowanceQuantityBase,
        chain,
        from: singleAddress,
        networks,
        transactionAction,
        requireNonce: true,
      });
      return interpretTxBasedOnEligibility({
        address: wallet.address,
        transactions: [{ evm: configuredTx }],
        eligibilityQueryData: eligibilityQuery.data?.data.eligible,
        eligibilityQueryStatus: eligibilityQuery.status,
        currency,
        origin,
      });
    },
    refetchOnWindowFocus: false,
  });

  const interpretationStatus = {
    isInitialLoading: isInterpretationLoading({
      isInitialLoading: interpretQuery.isInitialLoading,
      isError: interpretQuery.isError,
      supportsSimulations,
      hasInterpretation: interpretQuery.data != null,
    }),
    isError: interpretQuery.isError,
  };

  const interpretationHasCriticalWarning = hasCriticalWarning(interpretQuery.data?.data.warnings);

  /**
   * The interpretation is the _only_ source of the address action: we no longer
   * derive one locally from the raw transaction, because parsing an untrusted
   * dapp payload client-side produced confident-but-wrong summaries (WLT-2189).
   * It stays `null` while the request is in flight, which is fine: the view
   * renders in its uninterpreted form right away and fills in when the
   * interpretation arrives. We never hold the whole screen back — the security
   * check button is what carries the "Simulating..." state.
   */
  const addressAction = interpretQuery.data?.data.action ?? null;

  const view = params.get('view') || View.default;
  const advancedDialogRef = useRef<HTMLDialogElement | null>(null);
  const openAdvancedView = useCallback(() => {
    advancedDialogRef.current?.showModal();
  }, []);

  const feeValueCommonRef = useRef<string>(); /** for analytics only */
  const handleFeeValueCommonReady = useCallback((value: string) => {
    feeValueCommonRef.current = value;
  }, []);
  const feeValueFiatRef = useRef<number | null>(null); /** for analytics only */
  const handleFeeValueFiatReady = useCallback((value: number | null) => {
    feeValueFiatRef.current = value;
  }, []);

  const next = params.get('next');
  async function handleSentTransaction(res: SignTransactionResult) {
    if (preferences?.enableHoldToSignButton) {
      // small delay to show success state to the user before closing the popup
      await wait(500);
    }
    const windowId = params.get('windowId');
    invariant(windowId, 'windowId get-parameter is required');
    invariant(res.evm, 'Ethereum response is expected');
    windowPort.confirm(windowId, res.evm.hash);
    if (next) {
      navigate(next);
    }
  }

  const sendTxBtnRef = useRef<SendTxBtnHandle | null>(null);

  const { mutate: sendTransaction, ...sendTransactionMutation } = useMutation({
    mutationFn: async () => {
      invariant(sendTxBtnRef.current, 'SignTransactionButton not found');
      let tx = await configureTransactionToBeSigned(populatedTransaction, {
        requireNonce: paymasterEligible,
      });
      if (paymasterEligible) {
        tx = await fetchAndAssignPaymaster(tx, {
          source,
          apiClient: ZerionAPI,
        });
      }
      const feeValueCommon = feeValueCommonRef.current || null;
      const feeSpeed = configuration.networkFee.speed;
      const baseFee = getBaseFee(chainGasPrices ?? null);
      const feeGasPriceWei = getConfigurationEffectiveGasPrice(
        configuration.networkFee,
        chainGasPrices ?? null,
        baseFee,
      );
      const feeProvenance = getFeeProvenance(chainGasPrices ?? null, feeSpeed);
      return sendTxBtnRef.current.sendTransaction({
        transaction: { evm: tx },
        chain: chain.toString(),
        feeValueCommon,
        feeSpeed,
        feeGasPriceWei,
        networkFeeUsd: feeValueFiatRef.current ?? addressAction?.fee?.amount?.value ?? null,
        feeBlock: feeProvenance?.block ?? null,
        feeSource: feeProvenance?.source ?? null,
        feeFormulaVersion: feeProvenance?.formulaVersion ?? null,
        initiator: origin,
        clientScope: clientScope || 'External Dapp',
        addressAction,
      });
    },
    onMutate: () => 'sendTransaction',
    onSuccess: (tx) => handleSentTransaction(tx),
  });

  const maybeApproval = addressAction ? getActionApproval(addressAction) : null;

  const fungibleDecimals = maybeApproval?.fungible
    ? getDecimals({
        asset: maybeApproval.fungible,
        chain,
      })
    : null;

  const requestedAllowanceQuantityCommon =
    maybeApproval?.amount?.quantity ??
    (maybeApproval?.unlimited ? UNLIMITED_APPROVAL_AMOUNT.toFixed() : null);

  const requestedAllowanceQuantityBase =
    requestedAllowanceQuantityCommon && fungibleDecimals
      ? commonToBase(requestedAllowanceQuantityCommon, fungibleDecimals).toFixed()
      : null;

  const allowanceQuantityCommon =
    fungibleDecimals && allowanceQuantityBase
      ? baseToCommon(allowanceQuantityBase, fungibleDecimals).toFixed()
      : requestedAllowanceQuantityCommon;

  const handleChangeAllowance = (value: string) => {
    setAllowanceQuantityBase(value);
    navigate(-1);
  };

  const handleReject = () => {
    const windowId = params.get('windowId');
    invariant(windowId, 'windowId get-parameter is required');
    windowPort.reject(windowId);
    if (next) {
      navigate(next);
    }
  };

  return (
    <>
      <PopoverToast
        ref={toastRef}
        style={{
          bottom: 'calc(100px + var(--technical-panel-bottom-height, 0px))',
        }}
      >
        Copied to Clipboard
      </PopoverToast>
      <NavigationTitle title={null} documentTitle="Send Transaction" />
      <PageColumn>
        {view === View.default ? (
          <TransactionDefaultView
            networks={networks}
            chain={chain}
            origin={origin}
            wallet={wallet}
            addressAction={addressAction}
            allowanceQuantityCommon={allowanceQuantityCommon || null}
            customAllowanceQuantityBase={allowanceQuantityBase || null}
            interpretation={interpretQuery.data}
            interpretQuery={interpretationStatus}
            populatedTransaction={populatedTransaction}
            configuration={configuration}
            onConfigurationChange={handleConfigurationChange}
            paymasterEligible={paymasterEligible}
            paymasterPossible={paymasterPossible}
            paymasterWaiting={paymasterWaiting}
            onOpenAdvancedView={openAdvancedView}
            onFeeValueCommonReady={handleFeeValueCommonReady}
            onFeeValueFiatReady={handleFeeValueFiatReady}
            expectedGas={expectedGas}
          />
        ) : null}
        <CenteredDialog
          ref={advancedDialogRef}
          containerStyle={{ paddingBottom: 0 }}
          renderWhenOpen={() => {
            invariant(network, 'Network should be known to show transaction details');
            return (
              <>
                <DialogTitle title={<UIText kind="body/accent">Details</UIText>} closeKind="icon" />
                <TransactionAdvancedView
                  network={network}
                  interpretation={interpretQuery.data}
                  transaction={{ evm: populatedTransaction }}
                  addressAction={addressAction}
                  onCopyData={() => toastRef.current?.showToast()}
                />
              </>
            );
          }}
        />
        {view === View.customAllowance && network ? (
          <AllowanceView
            address={wallet.address}
            assetId={maybeApproval?.fungible?.id}
            requestedAllowanceQuantityBase={requestedAllowanceQuantityBase}
            value={allowanceQuantityBase}
            network={network}
            onChange={handleChangeAllowance}
            addressAction={addressAction}
          />
        ) : null}
        <Spacer height={16} />
      </PageColumn>
      <PageStickyFooter>
        <Spacer height={16} />
        <VStack style={{ textAlign: 'center' }} gap={8}>
          {sendTransactionMutation.isError ? (
            <ErrorMessage
              error={getError(sendTransactionMutation.error)}
              hardwareError={getHardwareError(sendTransactionMutation.error)}
            />
          ) : null}
          {view === View.customAllowance ? (
            <RenderArea name="sign-transaction-footer" />
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: interpretationHasCriticalWarning
                  ? '1fr'
                  : preferences?.enableKeyboardShortcutToSign
                    ? '1fr 2fr'
                    : '1fr 1fr',
                gap: 8,
              }}
            >
              <Button
                ref={focusNode}
                kind={interpretationHasCriticalWarning ? 'primary' : 'regular'}
                type="button"
                onClick={handleReject}
              >
                Cancel
              </Button>
              {preferences && globalPreferences ? (
                <SignTransactionButton
                  // TODO: set loading state when {sendTransactionMutation.isLoading}
                  // (important for paymaster flow)
                  wallet={wallet}
                  ref={sendTxBtnRef}
                  onClick={() => sendTransaction()}
                  isLoading={sendTransactionMutation.isLoading}
                  disabled={sendTransactionMutation.isLoading}
                  buttonKind={interpretationHasCriticalWarning ? 'danger' : 'primary'}
                  buttonTitle={interpretationHasCriticalWarning ? 'Proceed Anyway' : undefined}
                  holdToSign={preferences.enableHoldToSignButton}
                  bluetoothSupportEnabled={globalPreferences.bluetoothSupportEnabled}
                  keyboardShortcutEnabled={preferences.enableKeyboardShortcutToSign}
                />
              ) : null}
            </div>
          )}
        </VStack>
        <PageBottom />
      </PageStickyFooter>
    </>
  );
}

function EthSendTransaction() {
  const [params] = useSearchParams();
  const { data: wallet, isLoading } = useQuery({
    queryKey: ['wallet/uiGetCurrentWallet'],
    queryFn: () => walletPort.request('uiGetCurrentWallet'),
    useErrorBoundary: true,
  });
  const transactionStringified = params.get('transaction');
  invariant(transactionStringified, 'transaction get-parameter is required for this view');
  const origin = params.get('origin');
  invariant(origin, 'origin get-parameter is required for this view');
  const incomingTransaction = useMemo(
    () => JSON.parse(transactionStringified) as IncomingTransaction,
    [transactionStringified],
  );

  // NOTE: this hook populates {networks} with a network for resolved chainId
  // This is why the {networks} object has necessary data, but it's very implicit.
  const { populatedTransaction, expectedGas, isPrepared } = usePreparedTx(
    incomingTransaction,
    origin,
  );
  const { networks } = useNetworks();

  if (isLoading || !wallet || !networks || !populatedTransaction) {
    return null;
  }
  const chainId = normalizeChainId(populatedTransaction.chainId);
  const chain = chainId ? networks.getChainById(chainId) : null;
  invariant(chain, 'Could not resolve network or chainId');

  const clientScope = params.get('clientScope');

  return (
    <SendTransactionContent
      populatedTransaction={populatedTransaction}
      isPrepared={isPrepared}
      expectedGas={expectedGas}
      origin={origin}
      clientScope={clientScope}
      wallet={wallet}
      chain={chain}
      networks={networks}
    />
  );
}

function SolDefaultView({
  addressAction,
  rawTransactions,
  txInterpretQuery,
  origin,
  wallet,
  networks,
}: {
  origin: string;
  /** `null` when the transaction could not be interpreted */
  addressAction: AnyAddressAction | null;
  /** The whole batch for `signAllTransactions`, a single-item list otherwise */
  rawTransactions: StringBase64[];
  txInterpretQuery: ReturnType<typeof useInterpretTxBasedOnEligibility>;
  wallet: ExternallyOwnedAccount;
  networks: Networks;
}) {
  const isBatch = rawTransactions.length > 1;

  const advancedDialogRef = useRef<HTMLDialogElement | null>(null);

  const toastRef = useRef<PopoverToastHandle>(null);

  const network = networks.getByNetworkId(createChain(NetworkId.Solana));
  invariant(network, 'Network should be known to show transaction details');

  return (
    <>
      <SecurityStatusBackground />
      <PageTop />
      <VStack gap={8}>
        <VStack
          gap={8}
          style={{
            justifyItems: 'center',
            paddingBlock: 24,
            border: '1px solid var(--neutral-200)',
            backgroundColor: 'var(--light-background-transparent)',
            backdropFilter: 'blur(16px)',
            borderRadius: 12,
          }}
        >
          <SiteFaviconImg
            size={64}
            style={{ borderRadius: 16 }}
            url={origin}
            alt={`Logo for ${origin}`}
          />
          <UIText kind="headline/h2">
            {addressAction?.type.displayValue ??
              (isBatch ? 'Sign Transactions' : 'Sign Transaction')}
          </UIText>
          {isBatch ? (
            <UIText kind="small/regular" color="var(--neutral-500)">
              {`${rawTransactions.length} transactions`}
            </UIText>
          ) : null}
          <UIText kind="small/accent" color="var(--neutral-500)">
            <RequestInitiator origin={origin} />
          </UIText>
          <HStack gap={8} alignItems="center">
            <WalletAvatar address={wallet.address} size={20} active={false} borderRadius={6} />
            <UIText kind="small/regular">
              <WalletDisplayName wallet={wallet} />
            </UIText>
          </HStack>
        </VStack>
        {addressAction ? (
          <VStack
            gap={4}
            style={{
              ['--surface-background-color' as string]: 'var(--neutral-100)',
            }}
          >
            <AddressActionDetails
              address={wallet.address}
              addressAction={addressAction}
              network={network}
              showApplicationLine={false}
              allowanceQuantityCommon={null}
              customAllowanceQuantityBase={null}
              singleAssetElementEnd={null}
            />
          </VStack>
        ) : null}
        <HStack gap={8} style={{ gridTemplateColumns: '1fr 1fr' }}>
          <InterpretationSecurityCheck
            interpretation={txInterpretQuery.data}
            interpretQuery={txInterpretQuery}
          />
          <Button
            kind="regular"
            size={44}
            className="parent-hover"
            onClick={() => {
              advancedDialogRef.current?.showModal();
            }}
            style={{
              textAlign: 'start',
              borderRadius: 100,
              ['--parent-content-color' as string]: 'var(--neutral-500)',
              ['--parent-hovered-content-color' as string]: 'var(--black)',
            }}
          >
            <HStack gap={0} alignItems="center" justifyContent="center">
              <ScrollIcon />
              <span>Details</span>
              <ArrowDownIcon className="content-hover" style={{ width: 24, height: 24 }} />
            </HStack>
          </Button>
        </HStack>
        <RenderArea name="transaction-warning-section" />
      </VStack>
      <div style={{ marginTop: 'auto' }}>
        {addressAction?.fee ? (
          <AddressActionNetworkFee fee={addressAction.fee} isLoading={txInterpretQuery.isLoading} />
        ) : null}
      </div>

      <CenteredDialog
        ref={advancedDialogRef}
        containerStyle={{ paddingBottom: 0 }}
        renderWhenOpen={() => (
          <>
            <DialogTitle title={<UIText kind="body/accent">Details</UIText>} closeKind="icon" />
            <TransactionAdvancedView
              network={network}
              interpretation={txInterpretQuery.data}
              transaction={{ solana: rawTransactions }}
              addressAction={addressAction}
              onCopyData={() => toastRef.current?.showToast()}
            />
          </>
        )}
      ></CenteredDialog>

      <PopoverToast
        ref={toastRef}
        style={{
          bottom: 'calc(100px + var(--technical-panel-bottom-height, 0px))',
        }}
      >
        Copied to Clipboard
      </PopoverToast>
    </>
  );
}

function assertKnownSolanaMethodParam(
  value: string | null,
): asserts value is 'signTransaction' | 'signAndSendTransaction' | 'signAllTransactions' {
  invariant(
    value === 'signTransaction' ||
      value === 'signAndSendTransaction' ||
      value === 'signAllTransactions',
    `Unsupported Solana method ${value}`,
  );
}

/**
 * `transactions` always holds the _whole_ payload — the full batch for
 * `signAllTransactions`, a single-item list for the other methods — so that
 * interpretation and the details view never have to reach for "the first one".
 * `transaction` stays on the single-transaction methods only, because those are
 * the ones whose signing call takes exactly one transaction.
 */
function normalizeTxParams(params: URLSearchParams):
  | {
      method: 'signAllTransactions';
      transactions: StringBase64[];
      transaction: undefined;
    }
  | {
      method: 'signTransaction' | 'signAndSendTransaction';
      transactions: StringBase64[];
      transaction: StringBase64;
    } {
  const method = params.get('method');
  assertKnownSolanaMethodParam(method);
  const base64Tx = params.get('transaction');
  const base64Txs = params.get('transactions');
  if (method === 'signAllTransactions') {
    invariant(base64Txs, 'signAllTransactions: transactions param is required');
    const transactions = JSON.parse(base64Txs) as StringBase64[];
    invariant(transactions.length > 0, 'signAllTransactions: transactions param must not be empty');
    return { method, transaction: undefined, transactions };
  } else {
    invariant(base64Tx, 'transaction param is required');
    const transaction = base64Tx as StringBase64;
    return { method, transaction, transactions: [transaction] };
  }
}

function SolSendTransaction() {
  const [params] = useSearchParams();
  const { currency } = useCurrency();
  const { networks } = useNetworks();
  const origin = params.get('origin');
  const clientScope = params.get('clientScope');
  const txParams = useMemo(() => normalizeTxParams(params), [params]);

  invariant(origin, 'origin get-parameter is required for this view');

  const { data: wallet } = useQuery({
    queryKey: ['wallet/uiGetCurrentWallet'],
    queryFn: () => walletPort.request('uiGetCurrentWallet'),
    suspense: true,
    useErrorBoundary: true,
  });
  invariant(wallet, 'Wallet must be available');
  const { preferences } = usePreferences();
  // `interpretTxBasedOnEligibility` reads the source from preferences itself,
  // but it still has to take part in the query key so that toggling testnet
  // mode refetches the interpretation
  const source = preferences?.testnetMode?.on ? 'testnet' : 'mainnet';
  const { globalPreferences } = useGlobalPreferences();
  const sendTxBtnRef = useRef<SendTxBtnHandle | null>(null);

  const navigate = useNavigate();
  const next = params.get('next');

  async function handleSentTransaction(res: SignTransactionResult) {
    if (preferences?.enableHoldToSignButton) {
      // small delay to show success state to the user before closing the popup
      await wait(500);
    }
    const windowId = params.get('windowId');
    invariant(windowId, 'windowId get-parameter is required');
    invariant(res.solana, 'Solana response is expected');
    windowPort.confirm(windowId, res.solana);
    if (next) {
      navigate(next);
    }
  }

  const handleReject = () => {
    const windowId = params.get('windowId');
    invariant(windowId, 'windowId get-parameter is required');
    windowPort.reject(windowId);
    if (next) {
      navigate(next);
    }
  };

  const { transactions } = txParams;

  const interpretQuery = useQuery({
    // Failing to keepPreviousData currently may break AllowanceView
    // component because we will pass a nullish requestedAllowanceQuantityBase during refetch
    keepPreviousData: true,
    suspense: false,
    queryKey: [
      'interpretSolanaTransactions',
      currency,
      source,
      origin,
      wallet.address,
      transactions,
    ],
    queryFn: async () => {
      return interpretTxBasedOnEligibility({
        address: wallet.address,
        // The whole batch is interpreted, not just the first transaction —
        // the user confirms all of them with a single click (WLT-2189)
        transactions: transactions.map((solana) => ({ solana })),
        eligibilityQueryData: false,
        eligibilityQueryStatus: 'success',
        currency,
        origin,
      });
    },
    refetchOnWindowFocus: false,
  });

  /**
   * The interpretation is the _only_ source of the address action: we no longer
   * parse the raw transaction locally, because doing so on an untrusted dapp
   * payload produced confident-but-wrong summaries (WLT-2189). It stays `null`
   * while the request is in flight, which is fine: the view renders in its
   * uninterpreted form right away and fills in when the interpretation arrives.
   */
  const addressAction = interpretQuery.data?.data.action ?? null;

  const { mutate: sendTransaction, ...sendTransactionMutation } = useMutation({
    mutationFn: async () => {
      invariant(sendTxBtnRef.current, 'SignTransactionButton not found');
      if (txParams.method === 'signAllTransactions') {
        return sendTxBtnRef.current.signAllTransactions({
          transaction: { solana: txParams.transactions },
          chain: 'solana',
          feeValueCommon: null,
          initiator: origin,
          clientScope: clientScope || 'External Dapp',
          method: txParams.method,
          addressAction,
        });
      } else {
        return sendTxBtnRef.current.sendTransaction({
          transaction: { solana: txParams.transaction },
          chain: 'solana',
          feeValueCommon: null,
          initiator: origin,
          clientScope: clientScope || 'External Dapp',
          method: txParams.method,
          addressAction,
        });
      }
    },
    onMutate: () => 'sendTransaction',
    onSuccess: (tx) => handleSentTransaction(tx),
  });

  useBackgroundKind(whiteBackgroundKind);

  return (
    <>
      <NavigationTitle title={null} documentTitle="Send Transaction" />
      <PageColumn
        // different surface color on backgroundKind="white"
        style={{
          ['--surface-background-color' as string]: 'var(--neutral-100)',
        }}
      >
        {networks ? (
          <SolDefaultView
            rawTransactions={transactions}
            wallet={wallet}
            addressAction={addressAction}
            txInterpretQuery={interpretQuery}
            origin={origin}
            networks={networks}
          />
        ) : null}
        <Spacer height={16} />
      </PageColumn>
      <PageStickyFooter>
        <Spacer height={16} />
        <VStack style={{ textAlign: 'center' }} gap={8}>
          {sendTransactionMutation.isError ? (
            <ErrorMessage
              error={getError(sendTransactionMutation.error)}
              hardwareError={getHardwareError(sendTransactionMutation.error)}
            />
          ) : null}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: preferences?.enableKeyboardShortcutToSign
                ? '1fr 2fr'
                : '1fr 1fr',
              gap: 8,
            }}
          >
            <Button ref={focusNode} kind="regular" type="button" onClick={handleReject}>
              Cancel
            </Button>
            {preferences && globalPreferences ? (
              <SignTransactionButton
                wallet={wallet}
                ref={sendTxBtnRef}
                onClick={() => sendTransaction()}
                isLoading={sendTransactionMutation.isLoading}
                disabled={sendTransactionMutation.isLoading}
                buttonKind="primary"
                holdToSign={preferences.enableHoldToSignButton}
                bluetoothSupportEnabled={globalPreferences.bluetoothSupportEnabled}
                keyboardShortcutEnabled={preferences.enableKeyboardShortcutToSign}
              />
            ) : null}
          </div>
        </VStack>
        <PageBottom />
      </PageStickyFooter>
    </>
  );
}

export function SendTransaction() {
  const [params] = useSearchParams();
  if (params.get('ecosystem') === 'solana') {
    return <SolSendTransaction />;
  } else {
    return <EthSendTransaction />;
  }
}

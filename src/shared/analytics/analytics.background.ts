import { omit } from 'src/shared/omit';
import { LoginActivity, type Account } from 'src/background/account/Account';
import { emitter } from 'src/background/events';
import { INTERNAL_SYMBOL_CONTEXT } from 'src/background/Wallet/Wallet';
import { INTERNAL_ORIGIN } from 'src/background/constants';
import {
  getWalletNameFlagsChange,
  globalPreferences,
} from 'src/background/Wallet/GlobalPreferences';
import { dnaServiceEmitter } from 'src/modules/dna-service/dna.background';
import { estimateSessionExpiry } from 'src/background/user-activity';
import { ensureSolanaResult, getTxSender } from 'src/modules/shared/transactions/helpers';
import { getGas } from 'src/modules/ethereum/transactions/getGas';
import { WalletOrigin } from '../WalletOrigin';
import { isMnemonicContainer, isPrivateKeyContainer } from '../types/validators';
import { getError } from '../errors/getError';
import { runtimeStore } from '../core/runtime-store';
import { productionVersion } from '../packageVersion';
import { onIdle } from '../onIdle';
import { getSignedTransactionFeeParams } from './shared/signedTransactionFee';
import type { TransactionContextParams } from '../types/SignatureContextParams';
import type { SignTransactionResult } from '../types/SignTransactionResult';
import type { OrderPlaced } from '../types/OrderPlaced';
import { normalizeAddress } from '../normalizeAddress';
import { getAddressType } from '../wallet/classifiers';
import { CONFIDENTIAL_EVENT_NAMES } from '../types/confidential-events';
import type { NetworkFeeLevelChangedParams } from '../types/network-fee-events';
import { LABEL_ADDRESS_COPIED_EVENT } from '../types/label-events';
import { createParams as createBaseParams, sendToMetabase } from './analytics';
import {
  getProviderForMetabase,
  getProviderNameFromGroup,
} from './shared/getProviderNameFromGroup';
import { addressActionToAnalytics, toMaybeArr } from './shared/addressActionToAnalytics';
import { mixpanelTrack, mixpanelIdentify, mixpanelSetUserProperties } from './mixpanel';
import { getUserProperties } from './shared/getUserProperties';
import { omitNullParams } from './shared/omitNullParams';
import { gaCollect, prepareGaParams } from './google-analytics';
import { waitForAnalyticsIdSet } from './analyticsId';
import { getAssetVisibilityEvent } from './shared/assetVisibilityEvent';
import { whenAnalyticsEnabled } from './shared/whenAnalyticsEnabled';
import { redactAddresses } from './transactionFailure';
import type { TransactionFailure } from './transactionFailure';
import type { TypedData } from 'src/modules/ethereum/message-signing/TypedData';
import { getHyperliquidSignedMessageProperties } from './shared/hyperliquidSignature';
import { reportHyperliquidReferralStatus } from './shared/hyperliquidReferralStatus';
import {
  HYPERLIQUID_USER_SIGNED_DOMAIN_NAME,
  isOfficialHyperliquidOrigin,
} from 'src/modules/hyperliquid/security/hyperliquidTypedData';

const toEcosystemProperty = (value: 'evm' | 'solana') =>
  value === 'evm' ? 'EVM' : value === 'solana' ? 'Solana' : value;

function queryWalletProvider(account: Account, address: string) {
  const apiLayer = account.getCurrentWallet();
  const group = apiLayer.getWalletGroupByAddressSync({
    params: { address },
    context: INTERNAL_SYMBOL_CONTEXT,
  });
  return getProviderNameFromGroup(group);
}

function trackAppEvents({ account }: { account: Account }) {
  const eip6963Dapps = new Set<string>();
  const isAnalyticsEnabled = async () =>
    Boolean((await globalPreferences.getPreferences()).analyticsEnabled);
  const gated = <Args extends unknown[]>(listener: (...args: Args) => void | Promise<void>) =>
    whenAnalyticsEnabled(isAnalyticsEnabled, listener);

  const getProvider = (address: string) =>
    getProviderForMetabase(queryWalletProvider(account, address));
  const getCurrentAddress = () => account.getCurrentWallet().readCurrentAddress();

  const createParams: typeof createBaseParams = (eventParams) => {
    const params: typeof eventParams & {
      wallet_address?: string | null;
      wallet_provider?: string | null;
    } = eventParams;

    if (!params.wallet_address) {
      params.wallet_address = getCurrentAddress();
    }

    if (params.wallet_address) {
      params.wallet_address = normalizeAddress(params.wallet_address);
      if (!params.wallet_provider) {
        params.wallet_provider = getProvider(params.wallet_address);
      }
    }
    return createBaseParams(params);
  };

  emitter.on(
    'requestAccountsResolved',
    gated(async ({ origin, address, explicitly }) => {
      if (!explicitly) {
        return;
      }
      const params = createParams({
        request_name: 'dapp_connection',
        dapp_domain: origin,
        wallet_address: address,
        ecosystem: toEcosystemProperty(getAddressType(address)),
        eip6963_supported: eip6963Dapps.has(origin),
      });
      sendToMetabase('dapp_connection', params);
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack('DApp: DApp Connection', mixpanelParams);
    }),
  );

  emitter.on(
    'unlockedAppOpened',
    gated(async () => {
      await waitForAnalyticsIdSet();
      const params = createParams({ request_name: 'unlocked_app_opened' });
      /**
       * Global user properties tend to be replaced with updated values from time to time
       * We attach them to this event to track how user properties change over time
       */
      const userProfileProperties = await getUserProperties(account);
      const mixpanelParams: Record<string, unknown> = {
        ...omit(params, ['request_name', 'wallet_address']),
        ...userProfileProperties,
      };
      mixpanelTrack('General: App Opened', mixpanelParams);
    }),
  );

  emitter.on(
    'screenView',
    gated(async (data) => {
      await waitForAnalyticsIdSet();
      const params = createParams({
        request_name: 'screen_view',
        wallet_address: data.address,
        screen_name: data.pathname,
        previous_screen_name: data.previous,
        screen_size: data.screenSize,
        window_type: data.windowType,
      });
      sendToMetabase('screen_view', params);
      const mixpanelParams: Record<string, unknown> = omit(params, [
        'request_name',
        'wallet_address',
      ]);
      mixpanelTrack('General: Screen Viewed', mixpanelParams);
    }),
  );

  emitter.on(
    'screenView',
    gated(async (params) => {
      await waitForAnalyticsIdSet();
      const gaParams = await prepareGaParams({
        page_title: params.title,
        page_location: params.pathname,
      });
      gaCollect('page_view', gaParams);
    }),
  );

  emitter.on(
    'buttonClicked',
    gated(async (data) => {
      const { buttonName, buttonScope, pathname, walletAddress } = data;
      const params = createParams({
        request_name: 'button_clicked',
        screen_name: pathname,
        button_name: buttonName,
        wallet_address: walletAddress,
      });
      const event_name = `${buttonScope}: Button Pressed`;
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack(event_name, mixpanelParams);
    }),
  );

  emitter.on(
    'networkFeeLevelChanged',
    gated(async (data: NetworkFeeLevelChangedParams) => {
      const params = createParams({
        request_name: 'network_fee_level_changed',
        level: data.level,
        chain: data.chain,
        flow: data.flow,
      });
      mixpanelTrack(
        'Transaction: Network Fee Level Changed',
        omit(params, ['request_name', 'wallet_address']),
      );
    }),
  );

  emitter.on(
    'bannerClicked',
    gated(async (data) => {
      const { bannerName, pathname, walletAddress, bannerSource, bannerType } = data;
      const params = createParams({
        request_name: 'banner_clicked',
        screen_name: pathname,
        banner_name: bannerName,
        wallet_address: walletAddress,
        ...(bannerSource ? { source: bannerSource } : null),
        ...(bannerType ? { banner_type: bannerType } : null),
      });
      const event_name = 'General: Banner Clicked';
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack(event_name, mixpanelParams);
    }),
  );

  emitter.on(
    'labelAddressCopied',
    gated(async (data) => {
      const params = createParams({ request_name: 'label_address_copied', ...data });
      mixpanelTrack(LABEL_ADDRESS_COPIED_EVENT, omit(params, ['request_name', 'wallet_address']));
    }),
  );

  emitter.on(
    'assetVisibilityChanged',
    gated(async (data) => {
      const { event, properties } = getAssetVisibilityEvent(data);
      const params = createParams({
        request_name: 'asset_visibility_changed',
        wallet_address: data.walletAddress,
        ...properties,
      });
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack(event, mixpanelParams);
    }),
  );

  emitter.on(
    'perpsScreenViewed',
    gated(async (data) => {
      const params = createParams({
        request_name: 'perps_screen_viewed',
        screen_name: data.screen_name,
        asset_name: data.asset_name,
      });
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack('Perps: Screen Viewed', mixpanelParams);
    }),
  );

  emitter.on(
    'perpsButtonPressed',
    gated(async (data) => {
      const params = createParams({
        request_name: 'perps_button_pressed',
        button_name: data.button_name,
        screen_name: data.screen_name,
      });
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack('Perps: Button Pressed', mixpanelParams);
    }),
  );

  emitter.on(
    'perpsPositionAction',
    gated(async (data) => {
      const params = createParams({
        request_name: 'perps_position_action',
        ...data,
      });
      sendToMetabase('perps_position_action', params);
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack('Perps: Position Action', mixpanelParams);
    }),
  );

  emitter.on(
    'hyperliquidReferralPrompt',
    gated(async (data) => {
      const params = createParams({
        request_name: 'hyperliquid_referral_prompt',
        surface: data.surface,
        action: data.action,
        reason: data.reason ?? null,
        error_message: data.error_message ? redactAddresses(data.error_message) : null,
      });
      sendToMetabase('hyperliquid_referral_prompt', params);
      // The wallet address never goes to Mixpanel for this feature.
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack('Hyperliquid: Referral Prompt', mixpanelParams);
    }),
  );

  emitter.on(
    'hyperliquidTradePrompt',
    gated(async (data) => {
      const params = createParams({
        request_name: 'hyperliquid_trade_prompt',
        action: data.action,
        source: data.source,
        reason: data.reason ?? null,
      });
      sendToMetabase('hyperliquid_trade_prompt', params);
      // The wallet address never goes to Mixpanel for this feature.
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack('Hyperliquid: Trade Prompt', mixpanelParams);
    }),
  );

  emitter.on(
    'hyperliquidFundingPrompt',
    gated(async (data) => {
      const params = createParams({
        request_name: 'hyperliquid_funding_prompt',
        action: data.action,
        selected_chain: data.selected_chain ?? null,
        selected_symbol: data.selected_symbol ?? null,
        amount_usd: data.amount_usd ?? null,
        fees_usd: data.fees_usd ?? null,
      });
      sendToMetabase('hyperliquid_funding_prompt', params);
      // The wallet address never goes to Mixpanel for this feature.
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack('Hyperliquid: Funding Prompt', mixpanelParams);
    }),
  );

  emitter.on(
    'hyperliquidAccountCard',
    gated(async (data) => {
      const params = createParams({
        request_name: 'hyperliquid_account_card',
        action: data.action,
        equity_usd: data.equity_usd,
        unrealized_pnl_usd: data.unrealized_pnl_usd,
        positions_count: data.positions_count,
        source: data.source,
      });
      sendToMetabase('hyperliquid_account_card', params);
      // The wallet address never goes to Mixpanel for this feature.
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack('Hyperliquid: Account Card', mixpanelParams);
    }),
  );

  emitter.on(
    'confidentialAnalyticsEvent',
    gated(async (data) => {
      // the wallet address never goes to Mixpanel for this feature
      const params = createParams({
        request_name: 'confidential_balances',
        ...data.params,
      });
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack(CONFIDENTIAL_EVENT_NAMES[data.name], mixpanelParams);
    }),
  );

  emitter.on(
    'assetClicked',
    gated(async (data) => {
      const { assetId, assetName, pathname, section } = data;

      const params = createParams({
        request_name: 'asset_clicked',
        screen_name: pathname,
        asset_id: assetId,
        asset_name: assetName,
        section_id: section,
      });
      const event_name = 'General: Asset Clicked';
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack(event_name, mixpanelParams);
    }),
  );

  emitter.on(
    'globalError',
    gated(async ({ name, message }) => {
      const params = createParams({
        request_name: 'client_error',
        type: name,
        message,
      });
      sendToMetabase('client_error', params);
    }),
  );

  type TransactionSentContext = {
    status: 'success';
    result: SignTransactionResult;
  };
  type TransactionFailedContext = { status: 'failed'; failure: TransactionFailure };
  type OrderPlacedContext = { status: 'placed'; order: OrderPlaced };

  const trackTransactionSign = async (
    props: {
      context: { mode: 'default' | 'testnet' } & TransactionContextParams;
    } & (TransactionSentContext | TransactionFailedContext | OrderPlacedContext),
  ) => {
    const { context, status } = props;
    const {
      initiator,
      feeValueCommon,
      addressAction,
      quote,
      clientScope,
      chain,
      outputChain,
      warningWasShown = false,
      outputAmountColor = 'grey',
      actionType,
    } = context;

    const initiatorURL = new URL(initiator);
    const { origin, pathname } = initiatorURL;
    const isInternalOrigin = globalThis.location.origin === origin;
    const initiatorName = isInternalOrigin ? 'Extension' : 'External Dapp';
    const addressActionAnalytics = addressActionToAnalytics({
      addressAction,
      quote,
      outputChain: outputChain ?? null,
    });
    const preferences = await account
      .getCurrentWallet()
      .getPreferences({ context: INTERNAL_SYMBOL_CONTEXT });

    const commonParams = createParams({
      request_name: 'signed_transaction',
      screen_name: origin === initiator ? 'Transaction Request' : pathname,
      /* @deprecated */
      context: initiatorName,
      /* @deprecated */
      type: 'Sign',
      client_scope: clientScope ?? initiatorName,
      dapp_domain: isInternalOrigin ? null : origin,
      chain,
      network_fee_value: feeValueCommon,
      contract_type: quote ? (quote.contractMetadata.name ?? null) : null,
      hold_sign_button: Boolean(preferences.enableHoldToSignButton),
      warning_was_shown: warningWasShown,
      output_amount_color: outputAmountColor,
      transaction_success: status !== 'failed',
      backend_error_message: quote?.error?.message || null,
      // Effective slippage applied to the quote (manual or auto), in percent.
      slippage: quote?.finalSlippage ?? null,
      // Value computed by the autoslippage engine; present only in Auto mode.
      autoslippage: quote?.autoSlippage ?? null,
      action_type: actionType ?? null,
      execution_type: status === 'placed' ? 'intent' : 'transaction',
      ...omitNullParams(addressActionAnalytics),
    });

    const signedEvm = status === 'success' ? (props.result.evm ?? null) : null;
    const feeParams = getSignedTransactionFeeParams({
      chain,
      context,
      signedEvm,
    });
    const actionParams = omitNullParams(addressActionAnalytics);

    let statusParams;
    if (status === 'success') {
      const address = getTxSender(props.result);
      statusParams = {
        wallet_address: address, // transaction.from,
        gas: props.result.evm ? props.result.evm.gasLimit.toString() : null,
        /** Current requirement by analytics: send solana signatures as `hash` */
        hash: props.result.evm?.hash ?? ensureSolanaResult(props.result).signature,
        ecosystem: toEcosystemProperty(getAddressType(address)),
      };
    } else if (status === 'placed') {
      const address = props.order.address;
      statusParams = {
        wallet_address: address,
        order_id: props.order.orderId,
        quote_id: props.order.quoteId,
        ecosystem: toEcosystemProperty(getAddressType(address)),
      };
    } else {
      const { failure } = props;
      const errorMessage = redactAddresses(failure.message);
      statusParams = {
        transaction_error_message: errorMessage,
        backend_error_message: errorMessage,
        error_code: failure.code,
        error_stage: failure.stage,
        error_message: failure.nodeMessage ? redactAddresses(failure.nodeMessage) : null,
        ...(failure.address
          ? {
              wallet_address: failure.address,
              ecosystem: toEcosystemProperty(getAddressType(failure.address)),
            }
          : {}),
      };
    }

    const params = {
      ...commonParams,
      ...feeParams,
      network_fee: context.networkFeeUsd ?? actionParams.network_fee ?? null,
      gas_price: context.feeGasPriceWei ?? actionParams.gas_price ?? null,
      ...statusParams,
    };

    sendToMetabase('signed_transaction', params);
    const gaParams = await prepareGaParams(params);
    gaCollect('signed_transaction', gaParams);
    const mixpanelParams = omit(params, ['request_name', 'hash', 'wallet_address']);
    mixpanelTrack('Transaction: Signed Transaction', mixpanelParams);
  };

  emitter.on(
    'transactionSent',
    gated(async (result, context) => {
      trackTransactionSign({ status: 'success', result, context });
    }),
  );

  emitter.on(
    'orderPlaced',
    gated(async (order, context) => {
      trackTransactionSign({ status: 'placed', order, context });
    }),
  );

  emitter.on(
    'transactionFailed',
    gated(async (failure, context) => {
      trackTransactionSign({ status: 'failed', failure, context });
    }),
  );

  emitter.on(
    'quoteError',
    gated((quoteErrorContext) => {
      const { inputAsset, outputAsset } = quoteErrorContext;
      const inputAmount = Number(quoteErrorContext.inputAmount);
      const outputAmount =
        quoteErrorContext.outputAmount == null ? null : Number(quoteErrorContext.outputAmount);

      const params = createParams({
        request_name: 'client_error',
        action_type: quoteErrorContext.actionType,
        type: quoteErrorContext.type,
        name: quoteErrorContext.type,
        message: quoteErrorContext.message,
        backend_response_code: quoteErrorContext.errorCode || null,
        backend_error_message: quoteErrorContext.backendMessage || null,
        wallet_address: quoteErrorContext.address,
        client_scope: quoteErrorContext.context,
        context: quoteErrorContext.context,
        screen_name: quoteErrorContext.pathname,

        asset_address_sent: [quoteErrorContext.inputFungibleId],
        asset_address_received: [quoteErrorContext.outputFungibleId],
        asset_name_sent: toMaybeArr([inputAsset?.name]),
        asset_name_received: toMaybeArr([outputAsset?.name]),
        input_chain: quoteErrorContext.inputChain,
        output_chain: quoteErrorContext.outputChain,
        contract_type: quoteErrorContext.contractType || null,
        slippage: quoteErrorContext.slippage,

        asset_market_cap_sent: inputAsset?.usdMarketCap,
        asset_market_cap_received: outputAsset?.usdMarketCap,
        asset_fdv_sent: inputAsset?.usdFdv,
        asset_fdv_received: outputAsset?.usdFdv,
        usd_amount_sent:
          inputAsset?.usdPrice == null ? undefined : inputAmount * inputAsset.usdPrice,
        asset_amount_sent: toMaybeArr([inputAmount]),
        usd_amount_received:
          outputAmount == null || outputAsset?.usdPrice == null
            ? undefined
            : outputAmount * outputAsset.usdPrice,
        asset_amount_received: toMaybeArr([outputAmount]),
      });
      sendToMetabase('client_error', params);
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack('General: Client Error', mixpanelParams);
    }),
  );

  emitter.on(
    'transactionFormed',
    gated((context) => {
      const {
        formState,
        quote,
        inputAsset,
        outputAsset,
        inputTokenAmount,
        enoughBalance,
        warningWasShown,
        outputAmountColor,
        scope,
      } = context;
      const inputAmount = inputTokenAmount == null ? null : Number(inputTokenAmount);

      const params = createParams({
        request_name: 'swap_form_filled_out',
        client_scope: scope,
        screen_name: scope === 'Swap' ? 'Swap' : 'Bridge',
        action_type: scope === 'Swap' ? 'Trade' : 'Send',

        usd_amount_received: quote.outputAmount.usdValue ?? undefined,
        asset_amount_received: toMaybeArr([Number(quote.outputAmount.quantity)]),
        asset_name_received: toMaybeArr([outputAsset?.name]),
        asset_address_received: toMaybeArr([outputAsset?.address]),

        usd_amount_sent:
          inputAmount == null || inputAsset?.usdPrice == null
            ? undefined
            : inputAmount * inputAsset.usdPrice,
        asset_amount_sent: toMaybeArr([inputAmount]),
        asset_name_sent: toMaybeArr([inputAsset?.name]),
        asset_address_sent: toMaybeArr([inputAsset?.address]),

        gas: quote.transactionSwap?.evm ? Number(getGas(quote.transactionSwap.evm)) : undefined,
        network_fee: quote.networkFee?.amount?.usdValue ?? undefined,
        gas_price: quote.transactionSwap?.evm?.gasPrice ?? undefined,
        guaranteed_output_amount: quote.minimumOutputAmount.quantity,
        zerion_fee_percentage: quote.protocolFee.percentage,
        zerion_fee_usd_amount: quote.protocolFee.amount.usdValue ?? 0,
        input_chain: formState.inputChain,
        output_chain: formState.outputChain ?? formState.inputChain,
        // Effective slippage applied to the quote (manual or auto), in percent.
        slippage: quote.finalSlippage ?? undefined,
        // Value computed by the autoslippage engine; present only in Auto mode.
        autoslippage: quote.autoSlippage ?? undefined,
        contract_type: quote.contractMetadata.name,

        fdv_asset_sent: inputAsset?.usdFdv ?? undefined,
        fdv_asset_received: outputAsset?.usdFdv ?? undefined,

        enough_balance: enoughBalance,
        enough_allowance: Boolean(quote.transactionSwap),
        bridge_fee_usd_amount: quote.bridgeFee?.amount.usdValue ?? 0,
        warning_was_shown: warningWasShown,
        output_amount_color: outputAmountColor,
      });

      sendToMetabase('swap_form_filled_out', params);
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack('Transaction: Swap Form Filled Out', mixpanelParams);
    }),
  );

  async function handleSign({
    type,
    typedData,
    initiator,
    address,
    clientScope,
  }: {
    type: 'typedDataSigned' | 'messageSigned';
    typedData?: TypedData;
    initiator: string;
    address: string;
    clientScope: string | null;
  }) {
    if (!clientScope && initiator === INTERNAL_ORIGIN) {
      // Do not send analytics event for internal actions,
      // e.g. a signature made before an invitation fetch request
      return;
    }
    const initiatorURL = new URL(initiator);
    const { origin } = initiatorURL;
    const isInternalOrigin = globalThis.location.origin === origin;
    const initiatorName = isInternalOrigin ? 'Extension' : 'External Dapp';

    /* @deprecated */
    const eventToMethod = {
      // values are ethers method names
      typedDataSigned: '_signTypedData',
      messageSigned: 'signMessage',
    } as const;

    const eventToActionType = {
      typedDataSigned: 'eth_signTypedData',
      messageSigned: 'personal_sign',
    } as const;

    const preferences = await account
      .getCurrentWallet()
      .getPreferences({ context: INTERNAL_SYMBOL_CONTEXT });

    const params = createParams({
      request_name: 'signed_message',
      /* @deprecated */
      type: eventToMethod[type] ?? 'unexpected type',
      /* @deprecated */
      context: initiatorName,
      client_scope: clientScope ?? initiatorName,
      action_type: eventToActionType[type] ?? 'unexpected type',
      wallet_address: address,
      address,
      dapp_domain: isInternalOrigin ? null : origin,
      hold_sign_button: Boolean(preferences.enableHoldToSignButton),
      ...getHyperliquidSignedMessageProperties(typedData),
    });
    sendToMetabase('signed_message', params);
    const gaParams = await prepareGaParams(params);
    gaCollect('signed_message', gaParams);
    const mixpanelParams = omit(params, ['request_name', 'wallet_address', 'address']);
    mixpanelTrack('Transaction: Signed Message', mixpanelParams);

    if (
      typedData?.domain?.name === HYPERLIQUID_USER_SIGNED_DOMAIN_NAME &&
      isOfficialHyperliquidOrigin(origin)
    ) {
      void reportHyperliquidReferralStatus({
        address,
        setUserProperties: mixpanelSetUserProperties,
      });
    }
  }

  emitter.on(
    'typedDataSigned',
    gated(async ({ typedData, ...rest }) => {
      handleSign({ type: 'typedDataSigned', typedData, ...rest });
    }),
  );
  emitter.on(
    'messageSigned',
    gated(async ({ message, ...rest }) => {
      handleSign({ type: 'messageSigned', ...rest });
    }),
  );

  // TODO: add networks-related analytics
  emitter.on(
    'addEthereumChain',
    gated(async ({ values: [chainConfig], origin }) => {
      const wallet_address = getCurrentAddress();
      const params = createParams({
        request_name: 'custom_evm_network_created',
        source: origin,
        network_external_id: chainConfig.chainId,
        network_rpc_url_internal: chainConfig.rpcUrls[0],
        network_name: chainConfig.chainName,
        network_native_asset_symbol: chainConfig.nativeCurrency.symbol,
        network_explorer_home_url: chainConfig.blockExplorerUrls?.[0],
        wallet_address,
      });
      sendToMetabase('custom_evm_network_created', params);
    }),
  );

  emitter.on('globalPreferencesChange', (state, prevState) => {
    onIdle(async () => {
      const preferences = await globalPreferences.getPreferences();
      if (!preferences.analyticsEnabled) {
        return;
      }
      const { enabled: newlyEnabled, disabled: newlyDisabled } = getWalletNameFlagsChange(
        state,
        prevState,
      );

      newlyEnabled.forEach((key) => {
        const params = createParams({
          request_name: 'metamask_mode',
          enabled: true,
          dapp_domain: key,
        });
        sendToMetabase('metamask_mode', params);
      });
      newlyDisabled.forEach((key) => {
        const params = createParams({
          request_name: 'metamask_mode',
          enabled: false,
          dapp_domain: key,
        });
        sendToMetabase('metamask_mode', params);
      });
    });
  });

  emitter.on(
    'holdToSignPreferenceChange',
    gated(async (active) => {
      const params = createParams({
        request_name: 'hold_to_sign_prerefence',
        active,
      });
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack('Experiments: Hold Sign Button', mixpanelParams);
    }),
  );

  emitter.on(
    'keyboardShortcutToSignPreferenceChange',
    gated(async (active) => {
      const params = createParams({
        request_name: 'keyboard_shortcut_to_sign_preference',
        active,
      });
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack('Experiments: Keyboard Shortcut Sign', mixpanelParams);
    }),
  );

  emitter.on(
    'walletCreated',
    gated(async ({ walletContainer, origin }) => {
      for (const wallet of walletContainer.wallets) {
        const type =
          origin === WalletOrigin.extension
            ? 'created'
            : isPrivateKeyContainer(walletContainer)
              ? 'imported_private_key'
              : isMnemonicContainer(walletContainer)
                ? 'imported_seed_phrase'
                : 'connected';
        const wallet_provider = getProvider(wallet.address);

        const params = createParams({
          request_name: 'add_wallet',
          wallet_address: wallet.address.toLowerCase(),
          type,
          ecosystem: toEcosystemProperty(getAddressType(wallet.address)),
        });
        sendToMetabase('add_wallet', params);
        mixpanelTrack('Wallet: Wallet Added', {
          wallet_provider,
          type,
          ecosystem: params.ecosystem,
        });
      }
    }),
  );

  emitter.on(
    'firstScreenView',
    gated(async () => {
      await waitForAnalyticsIdSet();
      mixpanelTrack('General: Launch first time', {});
      const gaParams = await prepareGaParams({});
      gaCollect('first_open', gaParams);
    }),
  );

  emitter.on('eip6963SupportDetected', ({ origin }) => {
    eip6963Dapps.add(origin);
  });

  emitter.on(
    'backgroundScriptInitialized',
    gated(async () => {
      // We want to check whether background script got restarted in a way
      // that has led to an unexpected logout.
      // The browser restart is considered an expected logout.
      const { startupEvent, installedEvent } = runtimeStore.getState();

      const isIntentionalBrowserRestart = Boolean(startupEvent);

      const likelyReason = installedEvent
        ? installedEvent.reason
        : isIntentionalBrowserRestart
          ? 'browser restart'
          : 're-enabled by user';

      if (isIntentionalBrowserRestart) {
        return;
      }
      const hasExistingUser = await account.hasExistingUser();
      const didNotOnboardYet = !hasExistingUser;
      const isAuthenticated = account.isAuthenticated();
      const { loggedInAt } = await LoginActivity.getState();
      const didLogoutIntentionally = loggedInAt == null;

      if (didNotOnboardYet || isAuthenticated || didLogoutIntentionally) {
        return;
      }

      const sessionExpiry = await estimateSessionExpiry();

      /** We want to use this only if it differs from current version */
      const prevVersion = installedEvent?.previousVersion;
      const fromVersion = prevVersion && prevVersion !== productionVersion ? prevVersion : null;

      const params = createParams({
        request_name: 'background_script_reloaded',
        time_to_expiry: sessionExpiry.timeToExpiry,
        is_update_from_version: fromVersion,
        likely_reason: likelyReason,
      });
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      const event = 'General: Background Script Reloaded';
      mixpanelTrack(event, mixpanelParams);
    }),
  );

  dnaServiceEmitter.on(
    'registerError',
    gated(async (error, action) => {
      const request_name = 'client_error';
      const message = getError(error).message;
      const type = 'dna action';
      const params = createParams({ request_name, type, message, action });
      sendToMetabase(request_name, params);
    }),
  );

  emitter.on(
    'cloudflareChallengeIssued',
    gated(async () => {
      const params = createParams({
        request_name: 'cloudflare_challenge_issued',
      });
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack('General: Cloudflare Challenge Issued', mixpanelParams);
    }),
  );

  emitter.on(
    'passkeyLoginEnabled',
    gated(() => {
      const params = createParams({
        request_name: 'passkey_login_enabled',
      });
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack('General: Passkey Login Enabled', mixpanelParams);
    }),
  );

  emitter.on(
    'passkeyLoginDisabled',
    gated(() => {
      const params = createParams({
        request_name: 'passkey_login_disabled',
      });
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack('General: Passkey Login Disabled', mixpanelParams);
    }),
  );

  emitter.on(
    'passwordChangeSuccess',
    gated(() => {
      const params = createParams({
        request_name: 'password_change_success',
      });
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack('General: Password Change Success', mixpanelParams);
    }),
  );

  emitter.on(
    'passwordChangeError',
    gated(() => {
      const params = createParams({
        request_name: 'password_change_error',
      });
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack('General: Password Change Failed', mixpanelParams);
    }),
  );

  emitter.on(
    'mnemonicRestorationShown',
    gated(() => {
      const params = createParams({
        request_name: 'mnemonic_restoration_shown',
      });
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack('General: Mnemonic Restoration Shown', mixpanelParams);
    }),
  );

  emitter.on(
    'mnemonicRestorationSuccess',
    gated(() => {
      const params = createParams({
        request_name: 'mnemonic_restoration_success',
      });
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack('General: Mnemonic Restoration Success', mixpanelParams);
    }),
  );

  emitter.on(
    'mnemonicRestorationError',
    gated(() => {
      const params = createParams({
        request_name: 'mnemonic_restoration_error',
      });
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack('General: Mnemonic Restoration Failed', mixpanelParams);
    }),
  );

  emitter.on(
    'reportLedgerError',
    gated(async (errorMessage: string) => {
      const params = createParams({
        request_name: 'report_ledger_error',
        message: errorMessage,
      });
      const mixpanelParams = omit(params, ['request_name', 'wallet_address']);
      mixpanelTrack('General: Report Ledger Error', mixpanelParams);
    }),
  );
}

export function initialize({ account }: { account: Account }) {
  const handleUserId = async () => {
    const preferences = await globalPreferences.getPreferences();
    if (!preferences.analyticsEnabled) {
      return;
    }
    mixpanelIdentify(account);
  };
  account.on('authenticated', () => handleUserId());
  globalPreferences.on('change', (state, prevState) => {
    if (state.analyticsEnabled && !prevState.analyticsEnabled && account.getUser()) {
      handleUserId();
    }
  });
  return trackAppEvents({ account });
}

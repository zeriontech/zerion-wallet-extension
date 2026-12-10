import { createNanoEvents } from 'nanoevents';
import type { AddEthereumChainParameter } from 'src/modules/ethereum/types/AddEthereumChainParameter';
import type { TypedData } from 'src/modules/ethereum/message-signing/TypedData';
import type { ChainId } from 'src/modules/ethereum/transactions/ChainId';
import type { Chain } from 'src/modules/networks/Chain';
import type { TransactionFailure } from 'src/shared/analytics/transactionFailure';
import type { AssetVisibilityChangedParams } from 'src/shared/types/asset-events';
import type { BannerClickedParams, ButtonClickedParams } from 'src/shared/types/button-events';
import type { ConfidentialAnalyticsEvent } from 'src/shared/types/confidential-events';
import type { LabelAddressCopiedParams } from 'src/shared/types/label-events';
import type { NetworkFeeLevelChangedParams } from 'src/shared/types/network-fee-events';
import type { OrderPlaced } from 'src/shared/types/OrderPlaced';
import type { PerpsButtonPressedParams, PerpsPositionActionParams, PerpsScreenViewedParams } from 'src/shared/types/perps-events';
import type { QuoteErrorContext } from 'src/shared/types/QuoteErrorContext';
import type { MessageContextParams, TransactionContextParams, TransactionFormedContext } from 'src/shared/types/SignatureContextParams';
import type { SignTransactionResult } from 'src/shared/types/SignTransactionResult';
import type { WindowType } from 'src/shared/types/UrlContext';
import type { State as GlobalPreferencesState } from './Wallet/GlobalPreferences';
import type { WalletContainer } from './Wallet/model/types';
import type { WalletOrigin } from './Wallet/model/WalletOrigin';

export interface ScreenViewParams {
  title: string; pathname: string; previous: string | null; address: string | null;
  screenSize: string; windowType: WindowType;
}
export interface AssetClickedParams {
  assetId: string; assetName?: string; pathname: string; section: string;
}
export type BackgroundEvents = {
  backgroundScriptInitialized(): void;
  accountsChanged(): void;
  chainsUpdated(): void;
  chainChanged(chain: Chain, origin: string): void;
  'ui:chainSelected'(chain: Chain): void;
  globalError(data: { name: 'network_error' | 'signing_error'; message: string }): void;
  switchChainError(chainId: ChainId, origin: string, error: unknown): void;
  transactionFormed(context: TransactionFormedContext): void;
  transactionSent(result: SignTransactionResult, context: { mode: 'default' | 'testnet' } & TransactionContextParams): void;
  orderPlaced(order: OrderPlaced, context: { mode: 'default' | 'testnet' } & TransactionContextParams): void;
  transactionFailed(failure: TransactionFailure, context: { mode: 'default' | 'testnet' } & TransactionContextParams): void;
  quoteError(context: QuoteErrorContext): void;
  typedDataSigned(data: { typedData: TypedData; address: string } & MessageContextParams): void;
  messageSigned(data: { message: string; address: string } & MessageContextParams): void;
  userActivity(): void;
  sessionExpired(): void;
  requestAccountsResolved(data: { origin: string; address: string; explicitly: boolean }): void;
  screenView(data: ScreenViewParams): void;
  unlockedAppOpened(): void;
  firstScreenView(timestamp: number): void;
  walletCreated(wallet: { walletContainer: WalletContainer; origin: WalletOrigin; groupId: string | null }): void;
  addEthereumChain(data: { values: [AddEthereumChainParameter]; origin: string }): void;
  globalPreferencesChange(state: GlobalPreferencesState, previous: GlobalPreferencesState): void;
  holdToSignPreferenceChange(active: boolean): void;
  keyboardShortcutToSignPreferenceChange(active: boolean): void;
  eip6963SupportDetected(data: { origin: string }): void;
  uiClosed(data: { url: string | null }): void;
  buttonClicked(data: ButtonClickedParams): void;
  networkFeeLevelChanged(data: NetworkFeeLevelChangedParams): void;
  bannerClicked(data: BannerClickedParams): void;
  labelAddressCopied(data: LabelAddressCopiedParams): void;
  assetVisibilityChanged(data: AssetVisibilityChangedParams): void;
  cloudflareChallengeIssued(): void;
  assetClicked(data: AssetClickedParams): void;
  passkeyLoginEnabled(): void;
  passkeyLoginDisabled(): void;
  passwordChangeSuccess(): void;
  passwordChangeError(): void;
  mnemonicRestorationShown(): void;
  mnemonicRestorationSuccess(): void;
  mnemonicRestorationError(): void;
  reportLedgerError(errorMessage: string): void;
  perpsScreenViewed(data: PerpsScreenViewedParams): void;
  perpsButtonPressed(data: PerpsButtonPressedParams): void;
  perpsPositionAction(data: PerpsPositionActionParams): void;
  confidentialAnalyticsEvent(data: ConfidentialAnalyticsEvent): void;
};

export const emitter = createNanoEvents<BackgroundEvents>();
export const UI_ANALYTICS_EVENTS = [
  'buttonClicked', 'networkFeeLevelChanged', 'bannerClicked', 'labelAddressCopied',
  'assetVisibilityChanged', 'perpsScreenViewed', 'confidentialAnalyticsEvent',
  'perpsButtonPressed', 'perpsPositionAction', 'assetClicked', 'cloudflareChallengeIssued',
  'passkeyLoginEnabled', 'passkeyLoginDisabled', 'passwordChangeSuccess', 'passwordChangeError',
  'mnemonicRestorationShown', 'mnemonicRestorationSuccess', 'mnemonicRestorationError',
  'screenView', 'transactionFormed', 'unlockedAppOpened',
] as const satisfies readonly (keyof BackgroundEvents)[];

type UiName = (typeof UI_ANALYTICS_EVENTS)[number];
export type UiAnalyticsEvent = {
  [Name in UiName]: Parameters<BackgroundEvents[Name]> extends []
    ? { name: Name }
    : { name: Name; data: Parameters<BackgroundEvents[Name]>[0] }
}[UiName];

export function emitUiAnalyticsEvent(event: UiAnalyticsEvent) {
  if (!(UI_ANALYTICS_EVENTS as readonly string[]).includes(event.name)) {
    throw new Error(`Not a UI analytics event: ${String(event.name)}`);
  }
  const send = emitter.emit.bind(emitter) as (name: UiName, data?: unknown) => void;
  if ('data' in event) send(event.name, event.data);
  else send(event.name);
}

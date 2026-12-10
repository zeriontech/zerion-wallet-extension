import type { WalletListGroup } from 'src/shared/wallet/wallet-list';
import type { AccountContainer } from './AccountContainer';
import type { ActivityRecord } from './ActivityRecord';
import type { EthersV5TransactionResponse } from './ethers-v5-types';
import type { SignerContainer } from './WalletContainer';
import type { WalletOrigin } from './WalletOrigin';

export type WalletContainer = SignerContainer | AccountContainer;
export interface WalletGroup {
  id: string;
  walletContainer: WalletContainer;
  name: string;
  lastBackedUp: number | null;
  origin: WalletOrigin | null;
  created: number;
}
interface WalletManager {
  groups: WalletGroup[];
  currentAddress: string | null;
  internalMnemonicGroupCounter: number;
  internalHardwareGroupCounter?: number;
}
export interface AddressBookEntry { address: string; name?: string; }
interface PublicPreferences {
  showNetworkSwitchShortcut?: boolean;
  overviewChain?: string;
  configurableNonce?: boolean;
  configurableTransactionData?: boolean;
  invitationBannerDismissed?: boolean;
  recentAddresses?: string[];
  addressBook?: AddressBookEntry[];
  inviteFriendsBannerDismissed?: boolean;
  solanaBannerDismissed?: boolean;
  premiumBannerDismissed?: boolean;
  formPremiumBannerDismissed?: boolean;
  usDisclaimerDismissed?: boolean;
  exploreZeroBannerDismissed?: boolean;
  backupReminderDismissedTime?: number;
  restoreRecoveryPhraseReminderDismissedTime?: number;
  restoreRecoveryPhraseSuccess?: boolean;
  enableTestnets?: boolean;
  testnetMode?: null | { on: boolean };
  enableHoldToSignButton?: boolean | null;
  enableKeyboardShortcutToSign?: boolean | null;
  showTransactionsOnAssetChart?: boolean;
  walletsOrder?: WalletListGroup[];
  receiveToAnotherAddress?: boolean;
  addressesExcludedFromReceiverReadonlyWarning?: string[];
  crossChainSwapOnboardingShown?: boolean;
  oneTapCrossChainSwapOnboardingShown?: boolean;
  perpsOnboardingDismissed?: boolean;
  networkDistributionChartView?: 'grid' | 'lines';
  protocolDistributionChartView?: 'grid' | 'lines';
  depositCountryId?: string;
}
export interface Permission { addresses: string[]; chain?: string; solanaChain?: string; }
export interface WalletRecordVersion1 {
  version: 1; walletManager: WalletManager; permissions: Record<string, string[]>;
  transactions: EthersV5TransactionResponse[]; preferences: PublicPreferences;
}
export interface WalletRecordVersion2 {
  version: 2; walletManager: WalletManager; permissions: Record<string, Permission>;
  transactions: EthersV5TransactionResponse[]; preferences: PublicPreferences;
}
export interface WalletRecordVersion3 {
  version: 3; walletManager: WalletManager; permissions: Record<string, Permission>;
  transactions: EthersV5TransactionResponse[]; publicPreferences: PublicPreferences;
}
export interface WalletRecordVersion4 extends Omit<WalletRecordVersion3, 'version'> { version: 4; feed: unknown; }
export interface WalletRecordVersion5 extends Omit<WalletRecordVersion4, 'version'> { version: 5; }
export interface WalletRecord extends Omit<WalletRecordVersion5, 'version'> {
  version: 6; activityRecord: ActivityRecord;
}
export interface PendingWallet {
  walletContainer: WalletContainer;
  groupId: string | null;
  origin: WalletOrigin;
}

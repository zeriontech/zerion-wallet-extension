import type { Keypair } from '@solana/web3.js';
import { Connection } from '@solana/web3.js';
import { ethers } from 'ethers';
import { createNanoEvents } from 'nanoevents';
import type { Emitter } from 'nanoevents';
import { nanoid } from 'nanoid';
import { Provider as ZksProvider } from 'zksync-ethers';
import type { NotificationWindow } from 'src/background/NotificationWindow/NotificationWindow';
import { INTERNAL_ORIGIN, INTERNAL_ORIGIN_SYMBOL, INTERNAL_SYMBOL_CONTEXT } from 'src/background/constants';
import { BrowserStorage } from 'src/background/webapis/storage';
import { uint8ArrayToBase64 } from 'src/modules/crypto';
import { createTypedData, serializePaymasterTx } from 'src/modules/ethereum/account-abstraction/createTypedData';
import { broadcastTransactionPatched, checkEip712Tx } from 'src/modules/ethereum/account-abstraction/zksync-patch';
import { chainConfigStore } from 'src/modules/ethereum/chains/ChainConfigStore';
import { toCustomNetworkId } from 'src/modules/ethereum/chains/helpers';
import type { TypedData } from 'src/modules/ethereum/message-signing/TypedData';
import { prepareTypedData } from 'src/modules/ethereum/message-signing/prepareTypedData';
import { signTypedData } from 'src/modules/ethereum/message-signing/signTypedData';
import { toUtf8String } from 'src/modules/ethereum/message-signing/toUtf8String';
import { backgroundGetBestKnownTransactionCount } from 'src/modules/ethereum/transactions/getBestKnownTransactionCount/backgroundGetBestKnownTransactionCount';
import { normalizeTransactionChainId } from 'src/modules/ethereum/transactions/normalizeTransactionChainId';
import { prepareTransaction } from 'src/modules/ethereum/transactions/prepareTransaction';
import { removeSignature } from 'src/modules/ethereum/transactions/removeSignature';
import { prepareGasAndNetworkFee } from 'src/modules/ethereum/transactions/fetchAndAssignGasPrice';
import { createApprovalTransaction } from 'src/modules/ethereum/transactions/appovals';
import type { ChainId } from 'src/modules/ethereum/transactions/ChainId';
import type { IncomingTransaction, IncomingTransactionAA, IncomingTransactionWithChainId } from 'src/modules/ethereum/types/IncomingTransaction';
import type { AddEthereumChainParameter } from 'src/modules/ethereum/types/AddEthereumChainParameter';
import type { SerializableTransactionResponse } from 'src/modules/ethereum/types/TransactionResponsePlain';
import { NetworkId } from 'src/modules/networks/NetworkId';
import { Networks } from 'src/modules/networks/Networks';
import { createChain } from 'src/modules/networks/Chain';
import type { Chain } from 'src/modules/networks/Chain';
import { fetchNetworkByChainId, fetchNetworkById, getNetworksStore } from 'src/modules/networks/networks-store.background';
import { phishingDefenceService } from 'src/modules/phishing-defence/phishing-defence-service';
import type { DappSecurityStatus } from 'src/modules/phishing-defence/phishing-defence-service';
import { referralProgramService } from 'src/modules/referral-program/ReferralProgramService.background';
import type { RemoteConfig } from 'src/modules/remote-config';
import { getRemoteConfigValue } from 'src/modules/remote-config';
import { fromSecretKeyToEd25519 } from 'src/modules/solana/keypairs';
import { SolanaSigning } from 'src/modules/solana/signing';
import { isSolanaAddress } from 'src/modules/solana/shared';
import { solFromBase64, solToBase64 } from 'src/modules/solana/transactions/create';
import type { SolSignTransactionResult } from 'src/modules/solana/transactions/SolTransactionResponse';
import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.background';
import { Disposable } from 'src/shared/Disposable';
import { classifyEvmBroadcastError, classifySignError, classifySolanaBroadcastError } from 'src/shared/analytics/transactionFailure';
import type { TransactionFailureDetails } from 'src/shared/analytics/transactionFailure';
import { getError } from 'src/shared/errors/getError';
import { getEthersError } from 'src/shared/errors/getEthersError';
import { InvalidParams, OriginNotAllowed, RecordNotFound, SessionExpired, UserRejected } from 'src/shared/errors/errors';
import { parseError } from 'src/shared/errors/parse-error/parseError';
import { invariant } from 'src/shared/invariant';
import { isTruthy } from 'src/shared/isTruthy';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import { omit } from 'src/shared/omit';
import type { AtLeastOneOf } from 'src/shared/type-utils/OneOf';
import type { PartiallyRequired } from 'src/shared/type-utils/PartiallyRequired';
import type { ChannelContext, PrivateChannelContext } from 'src/shared/types/ChannelContext';
import type { StoredPermit } from 'src/shared/types/ConfidentialPermit';
import type { MessageContextParams, TransactionContextParams } from 'src/shared/types/SignatureContextParams';
import type { StringBase64 } from 'src/shared/types/StringBase64';
import type { IntentMultichain } from 'src/shared/types/Quote';
import type { OrderPlacedReport } from 'src/shared/types/OrderPlaced';
import type { QuoteErrorContext } from 'src/shared/types/QuoteErrorContext';
import { isMnemonicContainer, isReadonlyContainer } from 'src/shared/types/validators';
import type { BlockchainType } from 'src/shared/wallet/classifiers';
import { decodeMasked } from 'src/shared/wallet/encode-locally';
import type { LocallyEncoded } from 'src/shared/wallet/encode-locally';
import { lastUsedAddressStore } from '../user-activity';
import { searchStore } from '../search/SearchStore';
import { swapHashReporter, transactionService } from '../transactions/TransactionService';
import type { Credentials, SessionCredentials } from '../account/Credentials';
import { isSessionCredentials } from '../account/Credentials';
import { emitUiAnalyticsEvent, emitter } from '../events';
import type { UiAnalyticsEvent } from '../events';
import { globalPreferences } from './GlobalPreferences';
import type { State as GlobalPreferencesState } from './GlobalPreferences';
import { maskWallet, maskWalletGroup, maskWalletGroups } from './helpers/mask';
import { readSessionPermits, removeSessionPermits, writeSessionPermits } from './helpers/confidentialPermitsSession';
import { signSwapIntentPayload } from './helpers/signSwapIntentPayload';
import { toEthersWallet } from './helpers/toEthersWallet';
import type { Device, DeviceAccount } from './model/AccountContainer';
import { DeviceAccountContainer, ReadonlyAccountContainer } from './model/AccountContainer';
import type { MaskedBareWallet } from './model/BareWallet';
import { toPlainTransactionResponse } from './model/ethers-v5-types';
import type { PendingWallet, WalletRecord } from './model/types';
import { MnemonicWalletContainer, PrivateKeyWalletContainer } from './model/WalletContainer';
import { WalletOrigin } from './model/WalletOrigin';
import { WalletRecordModel } from './WalletRecord';
import { WalletStore } from './persistence';
import { PublicController } from './PublicController';

export { INTERNAL_SYMBOL_CONTEXT };

export type PublicMethodParams<T = undefined> = T extends undefined
  ? { id: string | number; context?: Partial<ChannelContext> }
  : { id: string | number; params: T; context?: Partial<ChannelContext> };
type WalletMethodParams<T = undefined> = T extends undefined
  ? { context?: Partial<ChannelContext | PrivateChannelContext> }
  : { params: T; context?: Partial<ChannelContext | PrivateChannelContext> };
interface WalletEvents {
  recordUpdated(): void;
  currentAddressChange(addresses: string[]): void;
  chainChanged(chain: Chain, origin: string): void;
  switchChainError(chainId: ChainId, origin: string): void;
  permissionsUpdated(): void;
}

export class Wallet {
  public publicEthereumController: PublicController;
  private userCredentials: Credentials | null;
  private pendingWallet: PendingWallet | null = null;
  record: WalletRecord | null = null;
  private timer: NodeJS.Timeout | number = 0;
  private disposer = new Disposable();
  walletStore = new WalletStore({}, 'wallet');
  emitter: Emitter<WalletEvents> = createNanoEvents();

  constructor(public id: string, credentials: Credentials | null, public notificationWindow: NotificationWindow) {
    this.userCredentials = credentials;
    this.disposer.add(globalPreferences.on('change', (state, previous) => emitter.emit('globalPreferencesChange', state, previous)));
    this.disposer.add(this.walletStore.on('change', () => void this.notifyStores()));
    this.disposer.add(emitter.on('transactionSent', (result, context) => {
      if (result.evm && context.clientScope === 'Swap') this.setLastSwapChainByAddress(result.evm.from, context.chain);
    }));
    void this.load();
    this.publicEthereumController = new PublicController(this, { notificationWindow });
  }

  destroy() { this.disposer.clearAll(); }
  private async load() {
    await this.walletStore.ready();
    if (!this.userCredentials) return;
    this.record = await this.walletStore.read(this.id, this.userCredentials);
    await this.notifyStores();
    if (this.record) this.emitter.emit('recordUpdated');
  }
  private async store() {
    if (!this.userCredentials) throw new Error('Cannot save pending wallet: encryptionKey is null');
    this.ensureRecord();
    await this.walletStore.save(this.id, this.userCredentials.encryptionKey, this.record);
  }
  async ready() { return this.walletStore.ready(); }
  async getId() { return this.id; }
  async userHeartbeat({ context }: WalletMethodParams) { this.internal(context); emitter.emit('userActivity'); }
  async verifyCredentials({ params }: PublicMethodParams<{ id: string; encryptionKey: string }>) {
    await this.walletStore.ready();
    await this.walletStore.check(params.id, params.encryptionKey);
  }
  hasSeedPhraseEncryptionKey() { return Boolean(this.userCredentials?.seedPhraseEncryptionKey); }
  removeSeedPhraseEncryptionKey() {
    if (this.userCredentials) {
      this.userCredentials.seedPhraseEncryptionKey = null;
      this.userCredentials.seedPhraseEncryptionKey_deprecated = null;
    }
  }
  private expireKey(delay: number) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.removeSeedPhraseEncryptionKey(), delay);
  }
  async updateCredentials({ params }: PublicMethodParams<{ credentials: Credentials; isNewUser: boolean }>) {
    this.id = params.credentials.id;
    this.userCredentials = params.credentials;
    this.expireKey(params.isNewUser ? 1_800_000 : 120_000);
    await this.load();
  }
  async resetCredentials() { this.userCredentials = null; }
  async checkBackupData({ context }: WalletMethodParams) { this.internal(context); return Boolean(await BrowserStorage.get(WalletStore.backupKey)); }
  async restoreBackupData({ context }: WalletMethodParams) {
    this.internal(context);
    const backup = await BrowserStorage.get(WalletStore.backupKey);
    invariant(backup, 'No backup data found');
    await BrowserStorage.set(WalletStore.key, backup);
    await BrowserStorage.remove(WalletStore.backupKey);
  }
  async reencodeWalletWithNewPassword(input: { oldCredentials: SessionCredentials; newCredentials: SessionCredentials }) {
    this.session(); this.ensureRecord();
    const record = await WalletRecordModel.reEncryptRecord(this.record, input.oldCredentials, input.newCredentials);
    return WalletRecordModel.encryptRecord(input.newCredentials.encryptionKey, record);
  }
  async verifyRecoveryPhraseCredentials({ credentials }: { credentials: SessionCredentials }) {
    this.session(); this.ensureRecord(); return WalletRecordModel.ensureSeedPhraseCredentials(this.record, credentials);
  }
  async restoreMnemonicWithInitialPassword(input: { initialCredentials: SessionCredentials; currentCredentials: SessionCredentials }) {
    this.session(); this.ensureRecord();
    const record = await WalletRecordModel.reEncryptMnemonicWithNewCredentialsIfNeeded(this.record, input.initialCredentials, input.currentCredentials);
    return WalletRecordModel.encryptRecord(input.currentCredentials.encryptionKey, record);
  }
  async reloadWalletStore() { this.walletStore = new WalletStore({}, 'wallet'); await this.walletStore.ready(); }

  async uiGenerateMnemonic({ params }: WalletMethodParams<{ ecosystems: BlockchainType[] }>) {
    const credentials = this.session();
    const walletContainer = await MnemonicWalletContainer.create({ credentials, ecosystems: params.ecosystems });
    this.pendingWallet = { origin: WalletOrigin.extension, groupId: null, walletContainer };
    return walletContainer.wallets.map(maskWallet);
  }
  async uiImportPrivateKey({ params }: WalletMethodParams<LocallyEncoded>) {
    const walletContainer = new PrivateKeyWalletContainer([{ privateKey: decodeMasked(params) }]);
    this.pendingWallet = { origin: WalletOrigin.imported, groupId: null, walletContainer };
    return maskWallet(walletContainer.getFirstWallet());
  }
  async uiImportSeedPhrase({ params }: WalletMethodParams<NonNullable<MaskedBareWallet['mnemonic']>[]>) {
    const credentials = this.session();
    const walletContainer = await MnemonicWalletContainer.create({
      credentials,
      wallets: params.map((mnemonic) => ({ mnemonic: { ...mnemonic, phrase: decodeMasked(mnemonic.phrase) } })),
    });
    const existing = this.record && WalletRecordModel.getMatchingExistingWalletGroup(this.record, walletContainer);
    this.pendingWallet = { origin: existing?.origin ?? WalletOrigin.imported, groupId: null, walletContainer };
    return maskWallet(walletContainer.getFirstWallet());
  }
  async uiImportHardwareWallet({ params }: WalletMethodParams<{ accounts: DeviceAccount[]; device: Device; provider: 'ledger' }>) {
    invariant(params.accounts.length, 'Must import at least 1 account');
    const walletContainer = new DeviceAccountContainer({ device: params.device, wallets: params.accounts, provider: params.provider });
    this.pendingWallet = { origin: WalletOrigin.imported, groupId: null, walletContainer };
    return walletContainer.getFirstWallet();
  }
  async uiImportReadonlyAddress({ params }: WalletMethodParams<{ address: string; name: string | null }>) {
    const walletContainer = new ReadonlyAccountContainer([params]);
    this.pendingWallet = { origin: WalletOrigin.imported, groupId: null, walletContainer };
    return walletContainer.getFirstWallet();
  }
  async uiApplyReferralCodeToAllWallets({ params, context }: WalletMethodParams<{ referralCode: string; eligibleAddresses: string[] }>) {
    this.internal(context); return referralProgramService.applyReferralCodeToAllWallets(params);
  }
  async getPendingRecoveryPhrase({ context }: WalletMethodParams) {
    this.internal(context); const credentials = this.session();
    return this.pendingWallet ? WalletRecordModel.getPendingRecoveryPhrase(this.pendingWallet, credentials) : null;
  }
  async getPendingWallet({ context }: WalletMethodParams) {
    this.internal(context); const wallet = this.pendingWallet?.walletContainer.getFirstWallet();
    return wallet ? maskWallet(wallet) : null;
  }
  async getRecoveryPhrase({ params, context }: WalletMethodParams<{ groupId: string }>) {
    this.internal(context); this.ensureRecord();
    return WalletRecordModel.getRecoveryPhrase(this.record, { groupId: params.groupId, credentials: this.session() });
  }
  async verifyRecoveryPhrase({ params, context }: WalletMethodParams<{ groupId: string; value: LocallyEncoded }>) {
    return (await this.getRecoveryPhrase({ params: { groupId: params.groupId }, context })).phrase === params.value;
  }
  async getPrivateKey({ params, context }: WalletMethodParams<{ address: string }>) {
    this.internal(context); this.session(); this.ensureRecord(); return WalletRecordModel.getPrivateKey(this.record, params);
  }
  getCurrentWalletSync({ context }: WalletMethodParams) {
    this.internal(context);
    if (!this.id || !this.record) return null;
    const address = this.readCurrentAddress();
    const wallet = address ? WalletRecordModel.getWalletByAddress(this.record, { address, groupId: null }) : null;
    const selected = wallet ?? WalletRecordModel.getFirstWallet(this.record);
    return selected ? maskWallet(selected) : null;
  }
  async uiGetCurrentWallet(input: WalletMethodParams) { return this.getCurrentWalletSync(input); }
  async uiGetWalletByAddress({ context, params }: WalletMethodParams<{ address: string; groupId: string | null }>) {
    this.internal(context); this.ensureRecord();
    if (!params.address) throw new Error('Illegal argument: address is required for this method');
    const wallet = WalletRecordModel.getWalletByAddress(this.record, params);
    return wallet ? maskWallet(wallet) : null;
  }
  async savePendingWallet() {
    if (!this.pendingWallet) throw new Error('Cannot save pending wallet: pendingWallet is null');
    if (!this.userCredentials) throw new Error('Cannot save pending wallet: userCredentials are null');
    const pending = this.pendingWallet;
    this.record = WalletRecordModel.createOrUpdateRecord(this.record, pending);
    this.pendingWallet = null;
    this.removeSeedPhraseEncryptionKey();
    await this.store();
    emitter.emit('walletCreated', pending);
  }

  async acceptOrigin({ params, context }: WalletMethodParams<{ origin: string; address: string }>) {
    this.internal(context); this.ensureRecord();
    this.record = WalletRecordModel.addPermission(this.record, params); void this.store(); this.emitter.emit('permissionsUpdated');
  }
  async removeAllOriginPermissions({ context }: PublicMethodParams) {
    this.internal(context); this.ensureRecord(); this.record = WalletRecordModel.removeAllOriginPermissions(this.record); void this.store(); this.emitter.emit('permissionsUpdated');
  }
  async removeSolanaPermissions({ context, params }: WalletMethodParams<{ origin: string; address?: string }>) {
    this.internal(context); this.ensureRecord(); this.record = WalletRecordModel.removeSolanaPermissions(this.record, params); void this.store(); this.emitter.emit('permissionsUpdated');
  }
  async removePermission({ context, params }: WalletMethodParams<{ origin: string; address?: string }>) {
    this.internal(context); this.ensureRecord(); this.record = WalletRecordModel.removePermission(this.record, params); void this.store(); this.emitter.emit('permissionsUpdated');
  }
  allowedOrigin(context: Partial<ChannelContext> | undefined, address: string): context is PartiallyRequired<ChannelContext, 'origin'> {
    if (!context?.origin) throw new Error('This method requires context');
    if (context.origin === INTERNAL_ORIGIN) return true;
    return Boolean(this.record && WalletRecordModel.isAccountAvailable(this.record, { address, origin: context.origin }));
  }
  async isAccountAvailableToOrigin({ params, context }: WalletMethodParams<{ address: string; origin: string }>) {
    this.internal(context); return Boolean(this.record && WalletRecordModel.isAccountAvailable(this.record, params));
  }
  async getOriginPermissions({ context }: PublicMethodParams) { this.internal(context); this.ensureRecord(); return this.record.permissions; }
  async setCurrentAddress({ params, context }: WalletMethodParams<{ address: string }>) {
    this.internal(context); this.ensureRecord(); this.record = WalletRecordModel.setCurrentAddress(this.record, params); void this.store();
    this.emitter.emit('currentAddressChange', [this.record.walletManager.currentAddress].filter(isTruthy));
  }
  readCurrentAddress() { return this.record?.walletManager.currentAddress ?? null; }
  ensureCurrentAddress() { const address = this.readCurrentAddress(); if (!address) throw new Error('Wallet is not initialized'); return address; }
  private ensureRecord(): asserts this is this & { record: WalletRecord } { if (!this.record) throw new RecordNotFound(); }
  private session() {
    if (!this.userCredentials || !isSessionCredentials(this.userCredentials)) throw new SessionExpired();
    return this.userCredentials;
  }
  private internal(context: Partial<ChannelContext | PrivateChannelContext> | undefined): void {
    if (context?.origin !== INTERNAL_ORIGIN && context?.origin !== INTERNAL_ORIGIN_SYMBOL) throw new OriginNotAllowed();
  }
  private stringOrigin(context: Partial<ChannelContext | PrivateChannelContext> | undefined) {
    this.internal(context); if (typeof context!.origin !== 'string') throw new Error('Origin must be a string');
  }
  async getCurrentAddress({ context }: WalletMethodParams) { this.internal(context); return this.readCurrentAddress(); }
  async uiGetWalletGroups({ context }: WalletMethodParams) { this.internal(context); return this.record ? maskWalletGroups(this.record.walletManager.groups) : null; }
  async getLastSwapChainByAddress({ params, context }: WalletMethodParams<{ address: string }>) {
    this.internal(context); this.ensureRecord(); return WalletRecordModel.getLastSwapChain(this.record, params);
  }
  private setLastSwapChainByAddress(address: string, chain: string) {
    this.ensureRecord(); this.record = WalletRecordModel.setLastSwapChain(this.record, { address, chain }); void this.store();
  }
  async uiGetWalletGroup({ params, context }: WalletMethodParams<{ groupId: string }>) {
    this.internal(context); const group = this.record?.walletManager.groups.find((item) => item.id === params.groupId); return group ? maskWalletGroup(group) : null;
  }
  getWalletGroupByAddressSync({ params, context }: WalletMethodParams<{ address: string }>) {
    this.internal(context); if (!this.record || !this.id) return null;
    const group = WalletRecordModel.getWalletGroupByAddress(this.record, params.address); return group ? maskWalletGroup(group) : null;
  }
  async getWalletGroupByAddress(input: WalletMethodParams<{ address: string }>) { return this.getWalletGroupByAddressSync(input); }
  async removeWalletGroup({ params, context }: WalletMethodParams<{ groupId: string }>) {
    this.internal(context); this.ensureRecord();
    const addresses = this.record.walletManager.groups.find((item) => item.id === params.groupId)?.walletContainer.wallets.map((w) => w.address) ?? [];
    this.record = WalletRecordModel.removeWalletGroup(this.record, params); void this.store(); await this.removeMissingPermits(addresses);
  }
  async renameWalletGroup({ params, context }: WalletMethodParams<{ groupId: string; name: string }>) {
    this.internal(context); this.ensureRecord(); this.record = WalletRecordModel.renameWalletGroup(this.record, params); void this.store();
  }
  async renameAddress({ params, context }: WalletMethodParams<{ address: string; name: string }>) {
    this.internal(context); this.ensureRecord(); this.record = WalletRecordModel.renameAddress(this.record, params); void this.store();
  }
  private signable(address: string) {
    return Boolean(this.record?.walletManager.groups.some((item) => !isReadonlyContainer(item.walletContainer) && item.walletContainer.getWalletByAddress(address)));
  }
  private async removeMissingPermits(addresses: string[]) { await removeSessionPermits(addresses.filter((address) => !this.signable(address))); }
  async uiGetConfidentialPermits({ params, context }: WalletMethodParams<{ address: string }>): Promise<StoredPermit[]> {
    this.internal(context); if (!this.signable(params.address)) return []; return (await readSessionPermits())[normalizeAddress(params.address)] ?? [];
  }
  async setConfidentialPermits({ params, context }: WalletMethodParams<{ address: string; permits: StoredPermit[] }>) {
    this.internal(context); this.ensureRecord(); if (!this.signable(params.address)) throw new Error(`Signable wallet for ${params.address} not found`); await writeSessionPermits(params.address, params.permits);
  }
  async clearConfidentialPermits({ params, context }: WalletMethodParams<{ address: string }>) { this.internal(context); await removeSessionPermits(params.address); }
  async removeAddress({ params, context }: WalletMethodParams<{ address: string; groupId: string | null }>) {
    this.internal(context); this.ensureRecord(); this.record = WalletRecordModel.removeAddress(this.record, params); void this.store(); await this.removeMissingPermits([params.address]);
  }
  async updateLastBackedUp({ params, context }: WalletMethodParams<{ groupId: string }>) {
    this.internal(context); this.ensureRecord(); if (!params.groupId) throw new Error('Must provide groupId');
    this.record = WalletRecordModel.updateLastBackedUp(this.record, { groupId: params.groupId, timestamp: Date.now() }); void this.store();
  }
  async getNoBackupCount({ context }: WalletMethodParams) {
    this.internal(context); this.ensureRecord();
    return this.record.walletManager.groups.filter((item) => isMnemonicContainer(item.walletContainer) && item.origin === WalletOrigin.extension && item.lastBackedUp == null).length;
  }
  async setPreferences({ params, context }: WalletMethodParams<{ preferences: Partial<WalletRecord['publicPreferences']> }>) {
    this.internal(context); this.ensureRecord(); this.record = WalletRecordModel.setPreferences(this.record, params); void this.store();
  }
  async getPreferences({ context }: WalletMethodParams) { this.internal(context); return WalletRecordModel.getPreferences(this.record); }
  async getSearchHistory({ context }: WalletMethodParams) { this.internal(context); await searchStore.ready(); return searchStore.getSearchHistory(); }
  async addRecentSearch({ params, context }: WalletMethodParams<{ fungibleId: string }>) { this.internal(context); searchStore.addRecentSearch(params.fungibleId); }
  async clearSearchHistory({ context }: WalletMethodParams) { this.internal(context); searchStore.clearSearchHistory(); }
  async removeRecentSearch({ params, context }: WalletMethodParams<{ fungibleId: string }>) { this.internal(context); searchStore.removeRecentSearch(params.fungibleId); }

  private async notifyStores() {
    const preferences = WalletRecordModel.getPreferences(this.record);
    chainConfigStore.setNetworksApiParams({ apiClient: ZerionAPI, source: preferences.testnetMode?.on ? 'testnet' : 'mainnet' });
    const address = this.readCurrentAddress();
    if (this.id && address) lastUsedAddressStore.setState({ address, walletModelId: this.id });
  }
  async getLastUsedAddress({ params, context }: WalletMethodParams<{ userId: string }>) {
    this.internal(context); const state = lastUsedAddressStore.getState(); return state?.walletModelId === params.userId ? state.address : null;
  }
  async getGlobalPreferences({ context }: WalletMethodParams) { this.internal(context); await globalPreferences.ready(); return globalPreferences.getPreferences(); }
  async setGlobalPreferences({ params, context }: WalletMethodParams<{ preferences: Partial<GlobalPreferencesState> }>) {
    this.internal(context); await globalPreferences.ready(); return globalPreferences.setPreferences(params.preferences);
  }
  async getRemoteConfigValue({ params, context }: WalletMethodParams<{ key: keyof RemoteConfig }>) { this.internal(context); return getRemoteConfigValue(params.key); }
  async createApprovalTransaction({ params, context }: WalletMethodParams<{ chain: string; contractAddress: string; allowanceQuantityBase: string; spender: string }>) {
    this.internal(context); const networks = await getNetworksStore(WalletRecordModel.getPreferences(this.record)).load({ chains: [params.chain] });
    const chainId = networks.getChainId(createChain(params.chain)); invariant(chainId, 'Chain id should exist for approve transaction');
    return { ...await createApprovalTransaction({ contractAddress: params.contractAddress, spenderAddress: params.spender, amountBase: params.allowanceQuantityBase }), chainId };
  }
  async switchChainForOrigin({ params, context }: WalletMethodParams<AtLeastOneOf<{ evmChain: string; solanaChain: string }> & { origin: string }>) {
    this.internal(context); this.setChainForOrigin({ origin: params.origin, evmChain: params.evmChain ? createChain(params.evmChain) : undefined, solanaChain: params.solanaChain ? createChain(params.solanaChain) : undefined } as Parameters<Wallet['setChainForOrigin']>[0]);
  }
  async uiChainSelected({ params, context }: WalletMethodParams<{ chain: string }>) { this.internal(context); emitter.emit('ui:chainSelected', createChain(params.chain)); }
  private async networkForOrigin(origin: string, standard: BlockchainType) {
    if (!this.record) return null; const chain = WalletRecordModel.getChainForOrigin(this.record, { origin, standard });
    return chain ? fetchNetworkById({ networkId: chain, preferences: WalletRecordModel.getPreferences(this.record), apiEnv: 'testnet-first' }) : null;
  }
  async getChainIdForOrigin({ origin }: { origin: string }) {
    const network = await this.networkForOrigin(origin, 'evm');
    if (network) return Networks.getChainId(network);
    if (this.readCurrentAddress() && isSolanaAddress(this.readCurrentAddress()!)) console.warn(`Solana does not support chainId (requested by ${origin})`);
    return '0x1' as ChainId;
  }
  async requestChainForOrigin({ params, context }: WalletMethodParams<{ origin: string; standard: BlockchainType }>) {
    this.internal(context); this.ensureRecord(); const network = await this.networkForOrigin(params.origin, params.standard);
    return network?.id ?? (params.standard === 'solana' ? NetworkId.Solana : NetworkId.Ethereum);
  }
  setChainForOrigin(params: Parameters<typeof WalletRecordModel.setChainForOrigin>[1]) {
    this.ensureRecord(); this.record = WalletRecordModel.setChainForOrigin(this.record, params); void this.store();
    if (params.evmChain) this.emitter.emit('chainChanged', params.evmChain, params.origin);
    if (params.solanaChain) this.emitter.emit('chainChanged', params.solanaChain, params.origin);
  }
  async uiGetEip712Transaction({ params, context }: WalletMethodParams<{ transaction: IncomingTransactionWithChainId }>) {
    this.internal(context); return createTypedData(prepareTransaction(params.transaction));
  }

  private async nodeUrl(chainId: ChainId) {
    const networks = await getNetworksStore(WalletRecordModel.getPreferences(this.record)).loadNetworksByChainId(chainId);
    return networks.getRpcUrlInternal(networks.getChainById(chainId));
  }
  private async provider(chainId: ChainId) { return new ethers.JsonRpcProvider(await this.nodeUrl(chainId)); }
  private keypair(address: string): Keypair {
    this.ensureRecord(); invariant(isSolanaAddress(address), 'Keypairs are for solana addresseses');
    const wallet = WalletRecordModel.getSignerWalletByAddress(this.record, address); invariant(wallet, `Signer wallet not found for ${address}`);
    return fromSecretKeyToEd25519(wallet.privateKey);
  }
  private offline(address = this.ensureCurrentAddress()) {
    this.ensureRecord(); const wallet = WalletRecordModel.getSignerWalletByAddress(this.record, address);
    if (!wallet) throw new Error('Signer wallet for this address is not found'); return toEthersWallet(wallet);
  }
  private async resolveChainId(transaction: IncomingTransactionAA, initiator: string) {
    const dapp = await this.getChainIdForOrigin({ origin: new URL(initiator).origin });
    const tx = normalizeTransactionChainId(transaction);
    if (initiator === INTERNAL_ORIGIN) { invariant(tx, 'Internal transaction must have a chainId'); return tx; }
    if (tx && tx !== dapp) throw new Error("Transaction chainId doesn't match dapp chainId");
    if (!tx) { console.warn('chainId field is missing from transaction object'); transaction.chainId = dapp; }
    const result = normalizeTransactionChainId(transaction); invariant(result, 'Could not resolve chainId for transaction'); return result;
  }
  private async sendTransaction(transaction: IncomingTransactionAA, txContext: TransactionContextParams, context: Partial<ChannelContext> | undefined) {
    this.internal(context); if (!transaction.from) throw new Error('"from" field is missing from the transaction object. Send from current address?');
    const current = this.ensureCurrentAddress();
    if (normalizeAddress(transaction.from) !== normalizeAddress(current)) throw new Error('transaction "from" field is different from currently selected address');
    const chainId = await this.resolveChainId(transaction, txContext.initiator);
    const { mode } = await this.assertMode({ chainId });
    const networks = await getNetworksStore(WalletRecordModel.getPreferences(this.record)).loadNetworksByChainId(chainId);
    const prepared = prepareTransaction(transaction);
    const withFee = txContext.initiator === INTERNAL_ORIGIN ? prepared : (await prepareGasAndNetworkFee(prepared, networks, 'node')).transaction;
    let ready = withFee;
    if (ready.nonce == null) {
      invariant(ready.from, '"from" field is missing from transaction');
      ready = { ...ready, nonce: (await backgroundGetBestKnownTransactionCount({ network: networks.getNetworkById(chainId), address: ready.from, defaultBlock: 'pending' })).value };
    }
    if (ready.customData?.paymasterParams) {
      const eip712 = omit(ready, ['authorizationList']);
      const signature = await this.signTypedData_v4({ context, params: { typedData: createTypedData(eip712), typedDataContext: txContext } });
      return this.sendSignedTransaction({ context, params: { serialized: serializePaymasterTx({ transaction: eip712, signature }), txContext } });
    }
    try {
      const response = await this.offline().connect(await this.provider(chainId)).sendTransaction({ ...ready, type: ready.type ?? undefined });
      const plain = toPlainTransactionResponse(removeSignature(response)); emitter.emit('transactionSent', { evm: plain }, { mode, ...txContext }); return plain;
    } catch (error) { this.transactionFailure(error, 'broadcast', current, mode, txContext, classifyEvmBroadcastError); throw getEthersError(error); }
  }
  async signAndSendTransaction({ params, context }: WalletMethodParams<[IncomingTransactionAA, TransactionContextParams]>) {
    this.internal(context); this.stringOrigin(context); if (!params[0]) throw new InvalidParams(); return this.sendTransaction(params[0], params[1], context as Partial<ChannelContext>);
  }
  private transactionFailure(error: unknown, stage: 'sign' | 'broadcast', address: string | null, mode: 'default' | 'testnet', context: TransactionContextParams, classify: (error: unknown) => TransactionFailureDetails) {
    const parsed = parseError(getError(error)); emitter.emit('transactionFailed', { message: parsed.display || parsed.message, stage, address, ...classify(error) }, { mode, ...context });
  }
  async solana_signTransaction({ params, context }: WalletMethodParams<{ transaction: StringBase64; params: TransactionContextParams; silent?: boolean }>): Promise<SolSignTransactionResult> {
    this.internal(context); this.stringOrigin(context); this.ensureRecord(); const address = this.ensureCurrentAddress();
    invariant(isSolanaAddress(address), 'Active address is not solana'); invariant(params.transaction, () => new InvalidParams());
    const { mode } = await this.assertMode({ id: createChain('solana') });
    try {
      const result = SolanaSigning.signTransaction(solFromBase64(params.transaction), this.keypair(address));
      if (!params.silent) emitter.emit('transactionSent', { solana: result }, { mode, ...params.params }); return result;
    } catch (error) { this.transactionFailure(error, 'sign', address, mode, params.params, classifySignError); throw error; }
  }
  async solana_signAllTransactions({ params, context }: WalletMethodParams<{ transactions: StringBase64[]; params: TransactionContextParams }>) {
    this.internal(context); this.stringOrigin(context); this.ensureRecord(); invariant(Array.isArray(params.transactions), () => new InvalidParams()); invariant(params.transactions.length, 'No transactions provided');
    const address = this.ensureCurrentAddress(); const { mode } = await this.assertMode({ id: createChain('solana') });
    try {
      const results = SolanaSigning.signAllTransactions(params.transactions.map(solFromBase64), this.keypair(address));
      for (const result of results) emitter.emit('transactionSent', { solana: result }, { mode, ...params.params, addressAction: results.length > 1 ? null : params.params.addressAction });
      return results;
    } catch (error) { this.transactionFailure(error, 'sign', address, mode, { ...params.params, addressAction: params.transactions.length > 1 ? null : params.params.addressAction }, classifySignError); throw error; }
  }
  private async broadcastSolana(signed: StringBase64, publicKey: string, txContext: TransactionContextParams, context: Partial<ChannelContext | PrivateChannelContext> | undefined) {
    this.internal(context); const { mode } = await this.assertMode({ id: createChain('solana') });
    const network = await getNetworksStore(WalletRecordModel.getPreferences(this.record)).fetchNetworkById('solana');
    const transaction = solFromBase64(signed);
    try {
      const signature = await new Connection(Networks.getNetworkRpcUrlInternal(network), 'confirmed').sendRawTransaction(transaction.serialize());
      const result = { signature, publicKey, tx: solToBase64(transaction) }; emitter.emit('transactionSent', { solana: result }, { mode, ...txContext }); return result;
    } catch (error) { this.transactionFailure(error, 'broadcast', publicKey, mode, txContext, classifySolanaBroadcastError); throw error; }
  }
  async solana_signAndSendTransaction({ params, context }: WalletMethodParams<{ transaction: StringBase64; params: TransactionContextParams }>) {
    const { tx, publicKey } = await this.solana_signTransaction({ params: { ...params, silent: true }, context }); return this.broadcastSolana(tx, publicKey, params.params, context);
  }
  async solana_sendTransaction({ params, context }: WalletMethodParams<{ signed: StringBase64; publicKey: string; params: TransactionContextParams }>) {
    this.internal(context); this.stringOrigin(context); this.ensureRecord(); return this.broadcastSolana(params.signed, params.publicKey, params.params, context);
  }
  async solana_signMessageWithAddress({ params, context }: WalletMethodParams<{ signerAddress: string; messageHex: string } & MessageContextParams>) {
    this.internal(context); const message = ethers.getBytes(params.messageHex); const result = SolanaSigning.signMessage(message, this.keypair(params.signerAddress));
    await this.registerPersonalSign({ params: { ...params, address: params.signerAddress, message } }); return { signatureSerialized: uint8ArrayToBase64(result.signature) };
  }
  async solana_signMessage({ params, context }: WalletMethodParams<{ messageHex: string } & MessageContextParams>) {
    this.internal(context); this.ensureRecord(); return this.solana_signMessageWithAddress({ params: { ...params, signerAddress: this.ensureCurrentAddress() }, context });
  }
  async sendSignedTransaction({ params, context }: WalletMethodParams<{ serialized: string; txContext: TransactionContextParams }>): Promise<SerializableTransactionResponse> {
    this.internal(context); this.stringOrigin(context); const networks = await getNetworksStore(WalletRecordModel.getPreferences(this.record)).load({ chains: [params.txContext.chain] });
    const chainId = networks.getChainId(createChain(params.txContext.chain)); invariant(chainId, 'Chain id should exist for send signed transaction'); const { mode } = await this.assertMode({ chainId });
    try {
      const response = checkEip712Tx(params.serialized)
        ? await broadcastTransactionPatched(new ZksProvider(await this.nodeUrl(chainId)), params.serialized)
        : await (await this.provider(chainId)).broadcastTransaction(params.serialized);
      const plain = toPlainTransactionResponse(removeSignature(response)); emitter.emit('transactionSent', { evm: plain }, { mode, ...params.txContext }); return plain;
    } catch (error) { this.transactionFailure(error, 'broadcast', this.readCurrentAddress(), mode, params.txContext, classifyEvmBroadcastError); throw getEthersError(error); }
  }
  async registerTypedDataSign({ params }: WalletMethodParams<{ address: string; typedData: TypedData | string } & MessageContextParams>) {
    emitter.emit('typedDataSigned', { ...params, typedData: prepareTypedData(params.typedData) });
  }
  async signTypedData_v4({ params, context }: WalletMethodParams<{ typedData: TypedData | string; typedDataContext: MessageContextParams }>) {
    this.internal(context); if (!params.typedData) throw new InvalidParams(); const signer = this.offline(); const signature = signTypedData(params.typedData, signer);
    await this.registerTypedDataSign({ params: { address: signer.address, typedData: params.typedData, ...params.typedDataContext } }); return signature;
  }
  async signSwapIntent({ params, context }: WalletMethodParams<{ intent: IntentMultichain }>) {
    this.internal(context); this.ensureRecord(); return signSwapIntentPayload(params.intent, { getEvmSigner: () => this.offline(), getSolanaKeypair: () => this.keypair(this.ensureCurrentAddress()) });
  }
  async registerPersonalSign({ params }: WalletMethodParams<{ address: string; message: string | ethers.BytesLike } & MessageContextParams>) {
    emitter.emit('messageSigned', { ...params, message: toUtf8String(params.message) });
  }
  async signMessage({ params, context }: WalletMethodParams<{ signerAddress: string; message: string; messageContextParams: MessageContextParams }>) {
    this.internal(context); const text = toUtf8String(params.message); const signer = this.offline(params.signerAddress);
    const signature = await signer.signMessage(ethers.isHexString(text) ? ethers.getBytes(text) : text);
    await this.registerPersonalSign({ params: { address: signer.address, message: params.message, ...params.messageContextParams } }); return signature;
  }
  async personalSign({ params, context }: WalletMethodParams<{ params: [string, string?, string?] } & MessageContextParams>) {
    this.internal(context); const { params: values, ...messageContextParams } = params;
    const [message] = values; if (message == null) throw new InvalidParams();
    return this.signMessage({ params: { signerAddress: this.ensureCurrentAddress(), message, messageContextParams }, context });
  }

  async removeEthereumChain({ params, context }: WalletMethodParams<{ chain: string }>) {
    this.ensureRecord(); for (const item of WalletRecordModel.getPermissionsByChain(this.record, { chain: createChain(params.chain) })) this.setChainForOrigin({ evmChain: createChain(NetworkId.Ethereum), origin: item.origin });
    return this.resetEthereumChain({ params, context });
  }
  async addEthereumChain({ params, context }: WalletMethodParams<{ values: [AddEthereumChainParameter]; origin: string; chain: string | null; prevChain: string | null }>) {
    this.internal(context); const chain = params.chain || toCustomNetworkId(params.values[0].chainId);
    const result = chainConfigStore.addEthereumChain(params.values[0], { id: chain, prevId: params.prevChain, origin: params.origin });
    this.emitter.emit('chainChanged', createChain(chain), params.origin); emitter.emit('addEthereumChain', { values: [result.value], origin: result.origin }); return result;
  }
  async resetEthereumChain({ params, context }: WalletMethodParams<{ chain: string }>) { this.internal(context); chainConfigStore.removeEthereumChain(createChain(params.chain)); }
  addVisitedEthereumChainInternal(chain: Chain) { chainConfigStore.addVisitedChain(chain); }
  async addVisitedEthereumChain({ params, context }: WalletMethodParams<{ chain: string }>) { this.internal(context); this.addVisitedEthereumChainInternal(createChain(params.chain)); }
  async removeVisitedEthereumChain({ params, context }: WalletMethodParams<{ chain: string }>) { this.internal(context); chainConfigStore.removeVisitedChain(createChain(params.chain)); }
  async pinEthereumChain({ params, context }: WalletMethodParams<{ chain: string }>) { this.internal(context); chainConfigStore.pinChain(createChain(params.chain)); }
  async unpinEthereumChain({ params, context }: WalletMethodParams<{ chain: string }>) { this.internal(context); chainConfigStore.unpinChain(createChain(params.chain)); }
  async setPinnedEthereumChains({ params, context }: WalletMethodParams<{ chains: string[] }>) { this.internal(context); chainConfigStore.setPinnedChains(params.chains); }
  async getOtherNetworkData({ context }: PublicMethodParams) {
    this.internal(context); await chainConfigStore.ready(); const state = chainConfigStore.getState();
    return { ethereumChainConfigs: state.ethereumChainConfigs, visitedChains: state.visitedChains ?? null, pinnedChains: state.pinnedChains ?? null };
  }
  async getPendingTransactions({ context }: PublicMethodParams) { this.internal(context); return this.record?.transactions ?? []; }
  async trackUiEvent({ context, params }: WalletMethodParams<UiAnalyticsEvent>) { this.internal(context); emitUiAnalyticsEvent(params); }
  async reportLedgerError({ context, params }: WalletMethodParams<{ errorMessage: string }>) { this.internal(context); emitter.emit('reportLedgerError', params.errorMessage); }
  async quoteError({ context, params }: WalletMethodParams<QuoteErrorContext>) { this.internal(context); emitter.emit('quoteError', params); }
  async uiReportOrderPlaced({ context, params }: WalletMethodParams<OrderPlacedReport>) {
    this.internal(context); const { context: txContext, ...order } = params; const { mode } = await this.assertMode({ id: createChain(txContext.chain) }); emitter.emit('orderPlaced', order, { mode, ...txContext });
  }
  async blockOriginWithWarning({ params }: WalletMethodParams<{ origin: string }>) { return phishingDefenceService.blockOriginWithWarning(params.origin); }
  async getDappSecurityStatus({ params }: WalletMethodParams<{ url?: string | null }>): Promise<{ status: DappSecurityStatus; isWhitelisted: boolean }> { return phishingDefenceService.getDappSecurityStatus(params.url); }
  async ignoreDappSecurityWarning({ params }: WalletMethodParams<{ url: string }>) { return phishingDefenceService.ignoreDappSecurityWarning(params.url); }

  private async mode(options: { chainId: ChainId; id?: undefined } | { id: Chain; chainId?: undefined }) {
    const preferences = WalletRecordModel.getPreferences(this.record);
    const network = options.chainId
      ? await fetchNetworkByChainId({ preferences, chainId: options.chainId, apiEnv: 'testnet-first' })
      : await fetchNetworkById({ preferences, networkId: options.id!, apiEnv: 'testnet-first' });
    const mode = preferences.testnetMode?.on ? 'testnet' as const : 'default' as const;
    return network && Boolean(network.testnet) !== Boolean(preferences.testnetMode?.on)
      ? { violation: true as const, network, mode }
      : { violation: false as const, network: null, mode };
  }
  private async assertMode(options: Parameters<Wallet['mode']>[0]) {
    const result = await this.mode(options);
    if (result.violation) throw new Error(`Testnet Mode violation: ${result.network.name} is a mainnet. Turn off Testnet Mode before continuing`);
    return result;
  }
  async ensureTestnetModeForChainId(chainId: ChainId, tabId: number | null) {
    const result = await this.mode({ chainId }); if (!result.violation) return;
    if (result.mode === 'default') return this.setPreferences({ context: INTERNAL_SYMBOL_CONTEXT, params: { preferences: { testnetMode: { on: true } } } });
    return new Promise<void>((resolve, reject) => this.notificationWindow.open({
      route: '/testnetModeGuard', search: `?targetNetwork=${JSON.stringify(result.network)}`,
      requestId: `${INTERNAL_ORIGIN}:${nanoid()}`, tabId,
      onResolve: async () => { await this.setPreferences({ context: INTERNAL_SYMBOL_CONTEXT, params: { preferences: { testnetMode: { on: false } } } }); resolve(); },
      onDismiss: () => reject(new UserRejected('User Rejected the Request')),
    }));
  }
  async ensureTestnetModeForTx(input: { transaction: IncomingTransaction; initiator: string; tabId: number | null }) {
    await this.ensureTestnetModeForChainId(await this.resolveChainId(input.transaction, input.initiator), input.tabId);
  }
  async getRpcUrlSolana() {
    const network = await getNetworksStore(WalletRecordModel.getPreferences(this.record)).fetchNetworkById('solana'); return Networks.getNetworkRpcUrlInternal(network);
  }
  async getRpcUrlByChainId({ chainId, type }: { chainId: ChainId; type: 'public' | 'internal' }) {
    const network = await fetchNetworkByChainId({ preferences: WalletRecordModel.getPreferences(this.record), chainId, apiEnv: 'testnet-first' });
    if (!network) return null; if (type === 'internal') return Networks.getNetworkRpcUrlInternal(network); if (type === 'public') return Networks.getRpcUrlPublic(network); throw new Error(`Invalid Argument: ${type}`);
  }
  async uiGetReportedSwapOrderId({ params, context }: WalletMethodParams<{ swapHash: string }>) { this.internal(context); invariant(params.swapHash, () => new InvalidParams()); return swapHashReporter.getReportedOrderId(params.swapHash); }
  async clearPendingTransactions({ context }: WalletMethodParams) { this.internal(context); transactionService.clearPendingTransactions(); }
  async devSeedLocalTransactions({ params, context }: WalletMethodParams<{ address: string; count: number }>) { this.internal(context); await transactionService.devSeedLocalTransactions(params); }
  async devClearSeededLocalTransactions({ context }: WalletMethodParams) { this.internal(context); await transactionService.devClearSeededLocalTransactions(); }
}

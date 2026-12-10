import { createDraft, finishDraft, produce } from 'immer';
import { nanoid } from 'nanoid';
import { decrypt, encrypt } from 'src/modules/crypto';
import { createChain } from 'src/modules/networks/Chain';
import type { Chain } from 'src/modules/networks/Chain';
import { isSolanaAddress } from 'src/modules/solana/shared';
import { toChecksumAddress } from 'src/modules/ethereum/toChecksumAddress';
import { invariant } from 'src/shared/invariant';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import type { AtLeastOneOf } from 'src/shared/type-utils/OneOf';
import { upgradeRecord } from 'src/shared/type-utils/versions';
import { assertSignerContainer, getContainerType, isHardwareContainer, isMnemonicContainer, isPrivateKeyContainer, isReadonlyContainer, isSignerContainer } from 'src/shared/types/validators';
import type { BlockchainType } from 'src/shared/wallet/classifiers';
import { getIndexFromPath } from 'src/shared/wallet/derivation-paths';
import { decryptMnemonic, isEncryptedMnemonic } from 'src/shared/wallet/encryption';
import { encodeForMasking } from 'src/shared/wallet/encode-locally';
import type { LocallyEncoded } from 'src/shared/wallet/encode-locally';
import { DEFAULT_WALLET_LIST_GROUPS } from 'src/shared/wallet/wallet-list';
import type { Credentials, SessionCredentials } from '../account/Credentials';
import { emitter } from '../events';
import { DeviceAccountContainer, ReadonlyAccountContainer } from './model/AccountContainer';
import type { ExternallyOwnedAccount } from './model/AccountContainer';
import type { BareWallet } from './model/BareWallet';
import type { PendingWallet, WalletContainer, WalletGroup, WalletRecord } from './model/types';
import { MnemonicWalletContainer, PrivateKeyWalletContainer } from './model/WalletContainer';
import { walletRecordUpgrades } from './model/versions';

const orderedGroups = (record: WalletRecord) => [...record.walletManager.groups]
  .sort((left, right) => getContainerType(left.walletContainer) - getContainerType(right.walletContainer));

function categoryName(record: WalletRecord | null, container: WalletContainer) {
  if (isReadonlyContainer(container) || isPrivateKeyContainer(container)) return '';
  const mnemonic = isMnemonicContainer(container);
  const hardware = isHardwareContainer(container);
  if (!mnemonic && !hardware) throw new Error('Unsupported group');
  const prefix = mnemonic ? 'Wallet' : `${container.provider[0].toUpperCase()}${container.provider.slice(1)}`;
  const used = record?.walletManager.groups ?? [];
  const counter = mnemonic
    ? record?.walletManager.internalMnemonicGroupCounter ?? 0
    : record?.walletManager.internalHardwareGroupCounter ?? 0;
  let value = `${prefix} Group #${counter + 1}`;
  while (used.some((group) => group.name === value)) value += ' (2)';
  return value;
}

function group(record: WalletRecord | null, container: WalletContainer, origin: WalletGroup['origin']): WalletGroup {
  return {
    id: nanoid(), walletContainer: container, name: categoryName(record, container),
    lastBackedUp: null, origin, created: Date.now(),
  };
}

function allAddresses(record: WalletRecord) {
  return new Set(record.walletManager.groups.flatMap((item) => item.walletContainer.wallets.map((w) => w.address)));
}

function repair(record: WalletRecord) {
  const addresses = allAddresses(record);
  if (record.walletManager.currentAddress && ![...addresses].some((value) => normalizeAddress(value) === normalizeAddress(record.walletManager.currentAddress!))) {
    record.walletManager.currentAddress = record.walletManager.groups[0]?.walletContainer.getFirstWallet()?.address ?? null;
  }
  for (const address of Object.keys(record.activityRecord)) if (!addresses.has(address)) delete record.activityRecord[address];
}

export function toPlainObject(record: WalletRecord) {
  return produce(record, (copy) => {
    copy.walletManager.groups = copy.walletManager.groups.map((item) => ({
      ...item,
      walletContainer: item.walletContainer.toPlainObject(),
    })) as typeof copy.walletManager.groups;
  });
}

export class WalletRecordModel {
  static verifyStateIntegrity(record: WalletRecord) {
    return produce(record, repair);
  }

  static getFirstWallet(record: WalletRecord): ExternallyOwnedAccount | null {
    return record.walletManager.groups[0]?.walletContainer.getFirstWallet();
  }

  static getWalletGroupByAddress(record: WalletRecord, address: string) {
    return orderedGroups(record).find((item) => item.walletContainer.getWalletByAddress(address)) ?? null;
  }

  static getWalletByAddress(record: WalletRecord, input: { address: string; groupId: string | null }) {
    const owner = input.groupId
      ? orderedGroups(record).find((item) => item.id === input.groupId)
      : this.getWalletGroupByAddress(record, input.address);
    return owner?.walletContainer.getWalletByAddress(input.address) ?? null;
  }

  static getSignerWalletByAddress(record: WalletRecord, address: string): BareWallet | null {
    for (const item of orderedGroups(record)) {
      if (isSignerContainer(item.walletContainer)) {
        const wallet = item.walletContainer.getWalletByAddress(address);
        if (wallet) return wallet;
      }
    }
    return null;
  }

  static getMatchingExistingWalletGroup(record: WalletRecord, container: WalletContainer) {
    if (!isMnemonicContainer(container)) return undefined;
    const mnemonic = container.getMnemonic();
    invariant(mnemonic?.phrase, 'Mnemonic not found');
    return record.walletManager.groups.find((item) => isSignerContainer(item.walletContainer) &&
      (container.seedHash
        ? container.seedHash === item.walletContainer.seedHash
        : item.walletContainer.getMnemonic()?.phrase === mnemonic.phrase));
  }

  private static async reencrypt(record: WalletRecord, oldCredentials: SessionCredentials,
    newCredentials: SessionCredentials, ignoreFailures: boolean) {
    const draft = createDraft(record);
    for (const item of draft.walletManager.groups) {
      if (!isMnemonicContainer(item.walletContainer)) continue;
      const mnemonic = item.walletContainer.getFirstWallet().mnemonic;
      if (!mnemonic) continue;
      let phrase: string;
      try { phrase = await decryptMnemonic(mnemonic.phrase, oldCredentials); }
      catch (error) { if (ignoreFailures) continue; throw error; }
      const secret = await encrypt(newCredentials.seedPhraseEncryptionKey, phrase);
      for (const wallet of item.walletContainer.wallets) if (wallet.mnemonic) wallet.mnemonic.phrase = secret;
    }
    return finishDraft(draft);
  }

  static reEncryptRecord(record: WalletRecord, oldCredentials: SessionCredentials, newCredentials: SessionCredentials) {
    return this.reencrypt(record, oldCredentials, newCredentials, false);
  }

  static async ensureSeedPhraseCredentials(record: WalletRecord, credentials: SessionCredentials) {
    for (const item of record.walletManager.groups) {
      if (!isMnemonicContainer(item.walletContainer)) continue;
      const phrase = item.walletContainer.getFirstWallet().mnemonic?.phrase;
      if (!phrase) continue;
      try { await decryptMnemonic(phrase, credentials); }
      catch { throw new Error('The recovery phrase password is incorrect.'); }
      return;
    }
  }

  static reEncryptMnemonicWithNewCredentialsIfNeeded(record: WalletRecord,
    oldCredentials: SessionCredentials, newCredentials: SessionCredentials) {
    return this.reencrypt(record, oldCredentials, newCredentials, true);
  }

  static createOrUpdateRecord(record: WalletRecord | null, pending: PendingWallet): WalletRecord {
    const container = pending.walletContainer;
    if (!record) {
      return {
        version: 6,
        walletManager: {
          groups: [group(null, container, pending.origin)],
          currentAddress: container.getFirstWallet().address,
          internalMnemonicGroupCounter: isMnemonicContainer(container) ? 1 : 0,
          internalHardwareGroupCounter: isHardwareContainer(container) ? 1 : 0,
        },
        transactions: [], permissions: {}, publicPreferences: {}, activityRecord: {}, feed: null,
      };
    }
    return produce(record, (copy) => {
      for (const wallet of container.wallets) {
        if (!wallet.name) wallet.name = this.getWalletByAddress(record, { address: wallet.address, groupId: null })?.name ?? null;
      }
      if (!isReadonlyContainer(container)) {
        for (const wallet of container.wallets) {
          const watched = copy.walletManager.groups.find((item) => isReadonlyContainer(item.walletContainer) && item.walletContainer.getWalletByAddress(wallet.address));
          if (watched) this.mutateRemoveAddress(copy, { address: wallet.address, groupId: watched.id });
        }
      }
      if (isPrivateKeyContainer(container)) {
        const key = container.getFirstWallet().privateKey;
        if (!copy.walletManager.groups.some((item) => isPrivateKeyContainer(item.walletContainer) && item.walletContainer.wallets.some((wallet) => wallet.privateKey === key))) {
          copy.walletManager.groups.push(group(record, container, pending.origin));
        }
      } else if (isMnemonicContainer(container)) {
        invariant(container.getMnemonic()?.phrase, 'Mnemonic not found');
        const existing = this.getMatchingExistingWalletGroup(copy, container);
        if (existing && container.seedHash) {
          assertSignerContainer(existing.walletContainer);
          for (const wallet of container.wallets) existing.walletContainer.addWallet(wallet, container.seedHash);
          existing.walletContainer.wallets.sort((a, b) => getIndexFromPath(a.mnemonic?.path ?? '') - getIndexFromPath(b.mnemonic?.path ?? ''));
        } else {
          copy.walletManager.internalMnemonicGroupCounter++;
          copy.walletManager.groups.push(group(record, container, pending.origin));
        }
      } else if (isHardwareContainer(container)) {
        copy.walletManager.internalHardwareGroupCounter = (copy.walletManager.internalHardwareGroupCounter ?? 0) + 1;
        copy.walletManager.groups.push(group(record, container, pending.origin));
      } else if (isReadonlyContainer(container)) {
        const address = container.getFirstWallet().address;
        if (!copy.walletManager.groups.some((item) => item.walletContainer.getWalletByAddress(address))) {
          copy.walletManager.groups.push(group(record, container, pending.origin));
        }
      } else throw new Error('Unknown Container type');
    });
  }

  static encryptRecord(key: string, record: WalletRecord) { return encrypt(key, toPlainObject(record)); }
  static decryptRecord(key: string, value: string) { return decrypt(key, value); }

  static async decryptAndRestoreRecord(value: string, credentials: Credentials) {
    const stored = await decrypt(credentials.encryptionKey, value) as WalletRecord;
    const record = upgradeRecord(stored, walletRecordUpgrades) as WalletRecord;
    record.walletManager.groups = await Promise.all(record.walletManager.groups.map(async (item) => {
      const plain = item.walletContainer;
      if (isMnemonicContainer(plain)) item.walletContainer = await MnemonicWalletContainer.restoreWalletContainer(plain, credentials);
      else if (isPrivateKeyContainer(plain)) item.walletContainer = new PrivateKeyWalletContainer(plain.wallets);
      else if (isHardwareContainer(plain)) item.walletContainer = new DeviceAccountContainer(plain);
      else if (isReadonlyContainer(plain)) item.walletContainer = new ReadonlyAccountContainer(plain.wallets);
      else throw new Error('Unexpected Account Container');
      return item;
    }));
    return this.verifyStateIntegrity(record);
  }

  static async getRecoveryPhrase(record: WalletRecord, input: { groupId: string; credentials: SessionCredentials }): Promise<{ phrase: LocallyEncoded; path: string }> {
    const item = record.walletManager.groups.find((candidate) => candidate.id === input.groupId);
    if (!item) throw new Error('Wallet Group not found');
    if (!isMnemonicContainer(item.walletContainer)) throw new Error('Not a Mnemonic Container');
    const mnemonic = item.walletContainer.getMnemonic();
    if (!mnemonic) throw new Error(`Missing mnemonic from wallet object for ${input.groupId}`);
    const phrase = isEncryptedMnemonic(mnemonic.phrase)
      ? await decryptMnemonic(mnemonic.phrase, input.credentials)
      : mnemonic.phrase;
    return { ...mnemonic, phrase: encodeForMasking(phrase) };
  }

  static async getPendingRecoveryPhrase(pending: PendingWallet, credentials: SessionCredentials) {
    if (!isMnemonicContainer(pending.walletContainer)) throw new Error('Pending wallet is not a Mnemonic Container');
    const secret = pending.walletContainer.getMnemonic()?.phrase;
    if (!secret) throw new Error('Pending wallet does not have a seed phrase');
    return encodeForMasking(await decryptMnemonic(secret, credentials));
  }

  static async getPrivateKey(record: WalletRecord, input: { address: string }) {
    const wallet = this.getSignerWalletByAddress(record, input.address);
    if (!wallet) throw new Error('Wallet with given address not found');
    return encodeForMasking(wallet.privateKey);
  }

  static setCurrentAddress(record: WalletRecord, input: { address: string }) {
    return produce(record, (copy) => { copy.walletManager.currentAddress = toChecksumAddress(input.address); });
  }

  static renameWalletGroup(record: WalletRecord, input: { groupId: string; name: string }) {
    return produce(record, (copy) => {
      const item = copy.walletManager.groups.find((candidate) => candidate.id === input.groupId);
      if (!item) throw new Error('Group not found');
      const error = this.nameError(input.name);
      if (error) throw new Error(error);
      item.name = input.name;
    });
  }

  private static nameError(name: string, minLength = 1) {
    if (typeof name !== 'string') return 'Must be a string';
    if (name.length < minLength) return 'Must have at least one character';
    if (name.length > 80) return 'Must be shorter than 80 characters';
    return null;
  }

  static removeWalletGroup(record: WalletRecord, input: { groupId: string }) {
    return produce(record, (copy) => {
      const index = copy.walletManager.groups.findIndex((item) => item.id === input.groupId);
      if (index < 0) throw new Error('Group not found');
      const removed = copy.walletManager.groups[index];
      const current = copy.walletManager.currentAddress;
      copy.walletManager.groups.splice(index, 1);
      if (removed.walletContainer.wallets.some((wallet) => wallet.address === current)) {
        copy.walletManager.currentAddress = copy.walletManager.groups[0]?.walletContainer.getFirstWallet().address ?? null;
      }
      repair(copy);
    });
  }

  static mutateRemoveAddress(record: WalletRecord, input: { address: string; groupId: string | null }) {
    const address = normalizeAddress(input.address);
    const index = record.walletManager.groups.findIndex((item) => input.groupId
      ? item.id === input.groupId
      : item.walletContainer.wallets.some((wallet) => normalizeAddress(wallet.address) === address));
    if (index < 0) throw new Error('Group not found');
    const item = record.walletManager.groups[index];
    const last = item.walletContainer.wallets.length === 1;
    if (last && isMnemonicContainer(item.walletContainer)) throw new Error('Removing last wallet from a Mnemonic group is not allowed. You can remove the whole group');
    if (last && isHardwareContainer(item.walletContainer)) throw new Error('Removing last wallet from a Hardware group is not allowed. You can remove the whole group');
    if (last) record.walletManager.groups.splice(index, 1);
    else item.walletContainer.removeWallet(input.address);
    if (record.walletManager.currentAddress && normalizeAddress(record.walletManager.currentAddress) === address) {
      record.walletManager.currentAddress = last
        ? record.walletManager.groups[0]?.walletContainer.getFirstWallet().address ?? null
        : item.walletContainer.getFirstWallet().address;
    }
    repair(record);
  }

  static removeAddress(record: WalletRecord, input: { address: string; groupId: string | null }) {
    return produce(record, (copy) => this.mutateRemoveAddress(copy, input));
  }

  static renameAddress(record: WalletRecord, input: { address: string; name: string }) {
    const error = this.nameError(input.name, 0);
    if (error) throw new Error(error);
    return produce(record, (copy) => {
      let found = false;
      for (const item of copy.walletManager.groups) for (const wallet of item.walletContainer.wallets) {
        if (normalizeAddress(wallet.address) === normalizeAddress(input.address)) {
          wallet.name = input.name || null;
          found = true;
        }
      }
      if (!found) throw new Error(`Wallet for ${input.address} not found`);
    });
  }

  static addPermission(record: WalletRecord, input: { address: string; origin: string }) {
    return produce(record, (copy) => {
      const permission = copy.permissions[input.origin] ??= { addresses: [] };
      permission.addresses = [...new Set([...permission.addresses, normalizeAddress(input.address)])];
    });
  }

  static isAccountAvailable(record: WalletRecord, input: { address: string; origin: string }) {
    return Boolean(record.permissions[input.origin]?.addresses.includes(normalizeAddress(input.address)));
  }

  static setChainForOrigin(record: WalletRecord, input: AtLeastOneOf<{ evmChain: Chain; solanaChain: Chain }> & { origin: string }) {
    return produce(record, (copy) => {
      const permission = copy.permissions[input.origin] ??= { addresses: [] };
      if (input.evmChain) permission.chain = input.evmChain.toString();
      if (input.solanaChain) permission.solanaChain = input.solanaChain.toString();
    });
  }

  static getChainForOrigin(record: WalletRecord, input: { origin: string; standard: BlockchainType }): Chain | null {
    const permission = record.permissions[input.origin];
    const value = input.standard === 'solana' ? permission?.solanaChain : permission?.chain;
    return value ? createChain(value) : null;
  }

  static getPermissionsByChain(record: WalletRecord, input: { chain: Chain }) {
    return Object.entries(record.permissions).filter(([, value]) => value.chain === input.chain.toString())
      .map(([origin, permission]) => ({ origin, permission }));
  }

  static removeAllOriginPermissions(record: WalletRecord) {
    return produce(record, (copy) => { copy.permissions = {}; });
  }

  static removePermission(record: WalletRecord, input: { origin: string; address?: string }) {
    return produce(record, (copy) => {
      const permission = copy.permissions[input.origin];
      if (!permission) throw new Error(`Record for ${input.origin} not found`);
      permission.addresses = input.address
        ? permission.addresses.filter((address) => address !== normalizeAddress(input.address!))
        : [];
      if (!permission.addresses.length) delete copy.permissions[input.origin];
    });
  }

  static removeSolanaPermissions(record: WalletRecord, input: { origin: string }) {
    return produce(record, (copy) => {
      const permission = copy.permissions[input.origin];
      if (!permission) throw new Error(`Record for ${input.origin} not found`);
      permission.addresses = permission.addresses.filter((address) => !isSolanaAddress(address));
      if (!permission.addresses.length) delete copy.permissions[input.origin];
    });
  }

  static getPreferences(record: WalletRecord | null) {
    const defaults: Required<WalletRecord['publicPreferences']> = {
      showNetworkSwitchShortcut: true, overviewChain: '', configurableNonce: false,
      configurableTransactionData: false, invitationBannerDismissed: false, recentAddresses: [],
      addressBook: [], inviteFriendsBannerDismissed: false, solanaBannerDismissed: false,
      premiumBannerDismissed: false, formPremiumBannerDismissed: false,
      usDisclaimerDismissed: false, exploreZeroBannerDismissed: false,
      backupReminderDismissedTime: 0, restoreRecoveryPhraseReminderDismissedTime: 0,
      restoreRecoveryPhraseSuccess: false, enableTestnets: false, testnetMode: null,
      enableHoldToSignButton: null, enableKeyboardShortcutToSign: null,
      showTransactionsOnAssetChart: true, walletsOrder: DEFAULT_WALLET_LIST_GROUPS,
      receiveToAnotherAddress: false, addressesExcludedFromReceiverReadonlyWarning: [],
      crossChainSwapOnboardingShown: false, oneTapCrossChainSwapOnboardingShown: false,
      perpsOnboardingDismissed: false, networkDistributionChartView: 'grid',
      protocolDistributionChartView: 'grid', depositCountryId: '',
    };
    return record ? { ...defaults, ...record.publicPreferences } : defaults;
  }

  static setPreferences(record: WalletRecord, input: { preferences: Partial<WalletRecord['publicPreferences']> }) {
    if (input.preferences.enableHoldToSignButton != null) emitter.emit('holdToSignPreferenceChange', input.preferences.enableHoldToSignButton);
    if (input.preferences.enableKeyboardShortcutToSign != null) emitter.emit('keyboardShortcutToSignPreferenceChange', input.preferences.enableKeyboardShortcutToSign);
    return produce(record, (copy) => { Object.assign(copy.publicPreferences, input.preferences); });
  }

  static updateLastBackedUp(record: WalletRecord, input: { groupId: string; timestamp: number }) {
    return produce(record, (copy) => {
      const item = copy.walletManager.groups.find((candidate) => candidate.id === input.groupId);
      if (!item) throw new Error(`Group with id ${input.groupId} not found`);
      item.lastBackedUp = input.timestamp;
    });
  }

  static getLastSwapChain(record: WalletRecord, input: { address: string }) {
    return record.activityRecord[input.address]?.lastSwapChain ?? null;
  }

  static setLastSwapChain(record: WalletRecord, input: { address: string; chain: string }) {
    return produce(record, (copy) => {
      (copy.activityRecord[input.address] ??= {}).lastSwapChain = input.chain;
    });
  }
}

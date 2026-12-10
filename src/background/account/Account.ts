import { payloadId } from '@walletconnect/jsonrpc-utils';
import { produce } from 'immer';
import type { EventsMap } from 'nanoevents';
import { createNanoEvents } from 'nanoevents';
import { nanoid } from 'nanoid';
import type { NotificationWindow } from 'src/background/NotificationWindow/NotificationWindow';
import { BrowserStorage, SessionStorage, clearStorageArtefacts } from 'src/background/webapis/storage';
import { createCryptoKey, createSalt, decrypt, encrypt } from 'src/modules/crypto';
import { getSHA256HexDigest } from 'src/modules/crypto/getSHA256HexDigest';
import { sha256 } from 'src/modules/crypto/sha256';
import { DnaService } from 'src/modules/dna-service/dna.background';
import { referralProgramService } from 'src/modules/referral-program/ReferralProgramService.background';
import { eraseAndUpdateToLatestVersion } from 'src/shared/core/version/shared';
import { currentUserKey, getCurrentUser } from 'src/shared/getCurrentUser';
import type { Passkey, PublicUser, User } from 'src/shared/types/User';
import { validate } from 'src/shared/validation/user-input';
import { clearSessionPermits } from '../Wallet/helpers/confidentialPermitsSession';
import { Wallet } from '../Wallet/Wallet';
import { peakSavedWalletState, WalletStore } from '../Wallet/persistence';
import { isSessionCredentials } from './Credentials';
import { credentialsKey } from './storage-keys';

type StoredCredentials = { encryptionKey: string };
type AccountEvents = { reset(): void; authenticated(): void };

class Events<E extends EventsMap> {
  private bus = createNanoEvents<E>();
  on<K extends keyof E>(event: K, callback: E[K]) { return this.bus.on(event, callback); }
  emit<K extends keyof E>(event: K, ...args: Parameters<E[K]>) { return this.bus.emit(event, ...args); }
}

export class LoginActivity {
  static recordLogin() { return BrowserStorage.set('loggedInAt', Date.now()); }
  static recordLogout() { return BrowserStorage.set('loggedInAt', null); }
  static async getState() { return { loggedInAt: await BrowserStorage.get<number | null>('loggedInAt') }; }
}

async function userKeys(user: User, input: { password: string } | { encryptionKey: string }) {
  if ('encryptionKey' in input) {
    return {
      id: user.id, encryptionKey: input.encryptionKey,
      seedPhraseEncryptionKey: null, seedPhraseEncryptionKey_deprecated: null,
    };
  }
  const [encryptionKey, seedPhraseEncryptionKey, legacy] = await Promise.all([
    sha256({ salt: user.id, password: input.password }),
    sha256({ salt: user.salt, password: input.password }),
    createCryptoKey(input.password, user.salt),
  ]);
  return {
    id: user.id, encryptionKey, seedPhraseEncryptionKey,
    seedPhraseEncryptionKey_deprecated: legacy,
  };
}

export class Account extends Events<AccountEvents> {
  private user: User | null = null;
  private encryptionKey: string | null = null;
  private wallet: Wallet;
  private notificationWindow: NotificationWindow;
  isPendingNewUser = false;

  constructor({ notificationWindow }: { notificationWindow: NotificationWindow }) {
    super();
    this.notificationWindow = notificationWindow;
    this.wallet = new Wallet('temporary', null, notificationWindow);
    new DnaService({ getWallet: () => this.wallet }).initialize({ account: this });
    referralProgramService.initialize({ getWallet: () => this.wallet });
    this.on('authenticated', () => {
      if (this.encryptionKey) void Account.writeCredentials({ encryptionKey: this.encryptionKey });
    });
  }

  private static writeCurrentUser(user: User) { return BrowserStorage.set(currentUserKey, user); }
  static readCurrentUser() { return BrowserStorage.get<User>(currentUserKey); }
  private static removeCurrentUser() { return BrowserStorage.remove(currentUserKey); }

  async getEncryptedPassword() { return (await Account.readCurrentUser())?.passkey ?? null; }
  async setEncryptedPassword(passkey: Passkey) {
    const user = await getCurrentUser();
    if (!user) throw new Error('No user found');
    await Account.writeCurrentUser(produce(user, (copy) => { copy.passkey = passkey; }));
  }
  async removeEncryptedPassword() {
    const user = await Account.readCurrentUser();
    if (!user) throw new Error('No user found');
    await Account.writeCurrentUser(produce(user, (copy) => { copy.passkey = null; }));
  }

  private static async writeCredentials(credentials: StoredCredentials) {
    await Promise.all([SessionStorage.set(credentialsKey, credentials), BrowserStorage.remove(credentialsKey)]);
    await LoginActivity.recordLogin();
  }
  private static async readCredentials() {
    return await SessionStorage.get<StoredCredentials>(credentialsKey) ??
      await BrowserStorage.get<StoredCredentials>(credentialsKey);
  }
  private static async removeCredentials() {
    await Promise.all([BrowserStorage.remove(credentialsKey), SessionStorage.remove(credentialsKey)]);
    await clearSessionPermits();
    await LoginActivity.recordLogout();
    await clearStorageArtefacts();
  }

  static async migrateCredentialsIfNeeded() {
    const value = await BrowserStorage.get<StoredCredentials>(credentialsKey);
    if (value) {
      await SessionStorage.set(credentialsKey, value);
      await BrowserStorage.remove(credentialsKey);
    }
  }

  static async ensureUserAndWallet() {
    const user = await Account.readCurrentUser();
    const table = await peakSavedWalletState();
    if (user && !table?.[user.id]) await Account.removeCurrentUser();
  }

  static async createUser(password: string): Promise<User> {
    const result = validate({ password });
    if (!result.valid) throw new Error(result.message);
    return { id: nanoid(36), salt: createSalt() };
  }

  async initialize() {
    const [credentials, user] = await Promise.all([Account.readCredentials(), Account.readCurrentUser()]);
    if (user && credentials && await this.verifyCredentials(user, credentials)) {
      await this.setUser(user, credentials);
    }
  }

  private reset() {
    this.user = null;
    this.encryptionKey = null;
    void this.wallet.resetCredentials();
    this.wallet.destroy();
    this.wallet = new Wallet('temporary', null, this.notificationWindow);
    this.emit('reset');
  }

  async verifyCredentials(user: User, credentials: StoredCredentials) {
    try {
      await this.wallet.verifyCredentials({ id: payloadId(), params: { id: user.id, encryptionKey: credentials.encryptionKey } });
      return true;
    } catch { return false; }
  }

  async verifyPassword(user: User, password: string) {
    return this.verifyCredentials(user, { encryptionKey: await sha256({ password, salt: user.id }) });
  }

  async login(user: User, password: string) {
    if (!await this.verifyPassword(user, password)) throw new Error('Incorrect password');
    await this.setUser(user, { password });
  }

  isAuthenticated() { return this.user !== null; }
  async hasExistingUser() { return Boolean(await Account.readCurrentUser()); }

  async setUser(user: User, input: { password: string } | { encryptionKey: string }, options: { isNewUser?: boolean } = {}) {
    this.user = user;
    this.isPendingNewUser = options.isNewUser ?? false;
    const credentials = await userKeys(user, input);
    this.encryptionKey = credentials.encryptionKey;
    await this.wallet.updateCredentials({ id: payloadId(), params: { credentials, isNewUser: this.isPendingNewUser } });
    if (!this.isPendingNewUser) this.emit('authenticated');
  }

  getEncryptionKey() { return this.encryptionKey; }
  getUser() { return this.user; }
  getCurrentWallet() { return this.wallet; }
  hasActivePasswordSession() { return this.wallet.hasSeedPhraseEncryptionKey(); }
  expirePasswordSession() { this.wallet.removeSeedPhraseEncryptionKey(); }

  async saveUserAndWallet() {
    if (!this.user || this.wallet.id === 'temporary') throw new Error('Cannot persist: invalid session state');
    await Account.writeCurrentUser(this.user);
    await this.wallet.savePendingWallet();
    if (this.isPendingNewUser) { this.isPendingNewUser = false; this.emit('authenticated'); }
    const table = await this.wallet.walletStore.getSavedState();
    this.wallet.walletStore.deleteMany(Object.keys(table).filter((id) => id !== this.user!.id));
  }

  async logout() { await Account.removeCredentials(); this.reset(); }

  async changePassword(user: User, oldPassword: string, newPassword: string) {
    if (!await this.verifyPassword(user, oldPassword)) throw new Error('Incorrect password');
    await BrowserStorage.set(WalletStore.backupKey, await BrowserStorage.get(WalletStore.key));
    const oldCredentials = await userKeys(user, { password: oldPassword });
    const newCredentials = await userKeys(user, { password: newPassword });
    if (!isSessionCredentials(oldCredentials) || !isSessionCredentials(newCredentials)) throw new Error('Full credentials are expected');
    const encrypted = await this.wallet.reencodeWalletWithNewPassword({ oldCredentials, newCredentials });
    await BrowserStorage.set(WalletStore.key, { [user.id]: encrypted });
    await this.wallet.reloadWalletStore();
    await this.setUser(user, { password: newPassword });
    await BrowserStorage.remove(WalletStore.backupKey);
  }

  async restoreMnemonicWithInitialPassword(user: User, initialPassword: string, currentPassword: string) {
    if (!await this.verifyPassword(user, currentPassword)) throw new Error('Incorrect password');
    const initialCredentials = await userKeys(user, { password: initialPassword });
    if (!isSessionCredentials(initialCredentials)) throw new Error('Full credentials are expected');
    try { await this.wallet.verifyRecoveryPhraseCredentials({ credentials: initialCredentials }); }
    catch { throw new Error('The initial password is incorrect.'); }
    await BrowserStorage.set(WalletStore.backupKey, await BrowserStorage.get(WalletStore.key));
    const currentCredentials = await userKeys(user, { password: currentPassword });
    if (!isSessionCredentials(currentCredentials)) throw new Error('Full credentials are expected');
    const encrypted = await this.wallet.restoreMnemonicWithInitialPassword({ initialCredentials, currentCredentials });
    await BrowserStorage.set(WalletStore.key, { [user.id]: encrypted });
    await this.wallet.reloadWalletStore();
    await this.setUser(user, { password: currentPassword });
    await BrowserStorage.remove(WalletStore.backupKey);
  }
}

Object.assign(globalThis, { getSHA256HexDigest, Account });

export type PublicMethodParams<T = undefined> = T extends undefined ? never : { params: T };

export class AccountPublicRPC {
  constructor(private account: Account) {}
  async isAuthenticated() { return this.account.isAuthenticated(); }
  async getExistingUser(): Promise<PublicUser | null> {
    const user = await Account.readCurrentUser();
    return user ? { id: user.id } : null;
  }
  async login({ params: { user, password } }: PublicMethodParams<{ user: PublicUser; password: string }>) {
    const stored = await Account.readCurrentUser();
    if (!stored || stored.id !== user.id) throw new Error(`User ${user.id} not found`);
    if (!await this.account.verifyPassword(stored, password)) throw new Error('Incorrect password');
    await this.account.login(stored, password);
    return user;
  }
  async hasActivePasswordSession() { return this.account.hasActivePasswordSession(); }
  async createUser({ params: { password } }: PublicMethodParams<{ password: string }>): Promise<PublicUser> {
    const user = await Account.createUser(password);
    await this.account.setUser(user, { password }, { isNewUser: true });
    return { id: user.id };
  }
  async saveUserAndWallet() { return this.account.saveUserAndWallet(); }
  async isPendingNewUser() { return this.account.isPendingNewUser; }
  async logout() { return this.account.logout(); }
  async eraseAllData() { await eraseAndUpdateToLatestVersion(); await this.account.logout(); }

  async setPasskey({ params }: PublicMethodParams<{ encryptionKey: string; password: string; salt: string; id: string }>) {
    const encryptedPassword = await encrypt(params.encryptionKey, { password: params.password });
    return this.account.setEncryptedPassword({ encryptedPassword, salt: params.salt, id: params.id });
  }
  async getPasskeyMeta() {
    const value = await this.account.getEncryptedPassword();
    if (!value) throw new Error('No passkey found');
    return { id: value.id, salt: value.salt };
  }
  async getPassword({ params: { encryptionKey } }: PublicMethodParams<{ encryptionKey: string }>) {
    const value = await this.account.getEncryptedPassword();
    if (!value) throw new Error('No passkey found');
    return (await decrypt<{ password: string }>(encryptionKey, value.encryptedPassword)).password;
  }
  async getPasskeyEnabled() { return Boolean(await this.account.getEncryptedPassword()); }
  async removePasskey() { return this.account.removeEncryptedPassword(); }

  private async existing(user: PublicUser) {
    const stored = await Account.readCurrentUser();
    if (!stored || stored.id !== user.id) throw new Error(`User ${user.id} not found`);
    return stored;
  }
  async changePassword({ params }: PublicMethodParams<{ oldPassword: string; newPassword: string; user: PublicUser }>) {
    const user = await this.existing(params.user);
    if (!await this.account.verifyPassword(user, params.oldPassword)) throw new Error('The current password is incorrect.');
    await this.account.login(user, params.oldPassword);
    await this.account.removeEncryptedPassword();
    return this.account.changePassword(user, params.oldPassword, params.newPassword);
  }
  async restoreMnemonicWithInitialPassword({ params }: PublicMethodParams<{ initialPassword: string; currentPassword: string; user: PublicUser }>) {
    const user = await this.existing(params.user);
    if (!await this.account.verifyPassword(user, params.currentPassword)) throw new Error('The current password is incorrect.');
    await this.account.login(user, params.currentPassword);
    return this.account.restoreMnemonicWithInitialPassword(user, params.initialPassword, params.currentPassword);
  }
}

import { immerable } from 'immer';
import type { Credentials, SessionCredentials } from 'src/background/account/Credentials';
import { isSessionCredentials } from 'src/background/account/Credentials';
import { encrypt } from 'src/modules/crypto';
import { invariant } from 'src/shared/invariant';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import type { BlockchainType } from 'src/shared/wallet/classifiers';
import { generateWalletsForEcosystems, restoreBareWallet, walletToObject } from 'src/shared/wallet/create';
import { decryptMnemonic, seedPhraseToHash } from 'src/shared/wallet/encryption';
import type { BareMnemonicWallet, BareWallet } from './BareWallet';
import { SeedType } from './SeedType';

export interface SignerContainer {
  seedType: SeedType;
  seedHash?: string;
  wallets: BareWallet[];
  getMnemonic(): BareWallet['mnemonic'] | null;
  getFirstWallet(): BareWallet;
  addWallet(wallet: BareWallet, seedHash: string): void;
  removeWallet(address: string): void;
  toPlainObject(): { seedType: SeedType; wallets: BareWallet[] };
  getWalletByAddress(address: string): BareWallet | null;
}

abstract class Signers implements SignerContainer {
  [immerable] = true;
  abstract seedType: SeedType;
  abstract seedHash?: string;
  abstract wallets: BareWallet[];

  getFirstWallet() { return this.wallets[0]; }
  getMnemonic() { return this.seedType === SeedType.mnemonic ? this.getFirstWallet().mnemonic : null; }
  abstract addWallet(wallet: BareWallet, seedHash: string): void;
  getWalletByAddress(address: string) {
    const key = normalizeAddress(address);
    return this.wallets.find((wallet) => normalizeAddress(wallet.address) === key) ?? null;
  }
  removeWallet(address: string) {
    const wallet = this.getWalletByAddress(address);
    if (wallet) this.wallets.splice(this.wallets.indexOf(wallet), 1);
  }
  toPlainObject() {
    return { ...this, wallets: this.wallets.map(walletToObject) };
  }
}

type MnemonicSeed = Partial<Omit<BareMnemonicWallet, 'mnemonic'>> & Pick<BareMnemonicWallet, 'mnemonic'>;
const missingMnemonic = 'Mnemonic Container is expected to have a wallet with a mnemonic';

export class MnemonicWalletContainer extends Signers {
  seedType = SeedType.mnemonic;
  seedHash: string | undefined;
  wallets: BareWallet[];

  constructor(wallets: MnemonicSeed[], seedHash: string) {
    super();
    this.seedHash = seedHash;
    this.wallets = wallets.length ? wallets.map((wallet) => {
      if (!wallet.mnemonic) throw new Error(missingMnemonic);
      return restoreBareWallet(wallet);
    }) : [restoreBareWallet({})];
  }

  static async create(input: {
    wallets?: MnemonicSeed[];
    credentials: SessionCredentials;
    ecosystems?: BlockchainType[];
  }) {
    const wallets = input.wallets?.length
      ? input.wallets
      : generateWalletsForEcosystems(input.ecosystems ?? ['evm']);
    const phrase = wallets[0]?.mnemonic?.phrase;
    invariant(phrase, missingMnemonic);
    const container = new MnemonicWalletContainer(wallets, await seedPhraseToHash(phrase));
    const secret = await encrypt(input.credentials.seedPhraseEncryptionKey, phrase);
    for (const wallet of container.wallets) if (wallet.mnemonic) wallet.mnemonic.phrase = secret;
    return container;
  }

  static async restoreWalletContainer(value: SignerContainer, credentials: Credentials) {
    invariant(value.seedType === SeedType.mnemonic, 'Must be a MnemonicWalletContainer');
    const wallets = value.wallets as BareMnemonicWallet[];
    if (wallets.some((wallet) => !wallet.mnemonic?.path || !wallet.mnemonic.phrase)) {
      throw new Error('Only mnemonic wallets are expected');
    }
    if (value.seedHash) return new MnemonicWalletContainer(wallets, value.seedHash);
    if (!isSessionCredentials(credentials)) {
      const restored = new MnemonicWalletContainer(wallets, '<temp>');
      restored.seedHash = undefined;
      return restored;
    }
    if (!wallets.length) return this.create({ wallets, credentials });
    const phrase = await decryptMnemonic(wallets[0].mnemonic.phrase, credentials);
    return this.create({
      credentials,
      wallets: wallets.map((wallet) => ({
        ...wallet,
        mnemonic: { ...wallet.mnemonic, phrase },
      })),
    });
  }

  static decryptMnemonic(phrase: string, credentials: SessionCredentials) {
    return decryptMnemonic(phrase, credentials);
  }

  addWallet(wallet: BareWallet, seedHash: string) {
    invariant(seedHash === this.seedHash,
      'Added wallet must have the same mnemonic as other wallets in the SignerContainer');
    if (!this.getWalletByAddress(wallet.address)) this.wallets.push(wallet);
  }
}

export class PrivateKeyWalletContainer extends Signers {
  seedType = SeedType.privateKey;
  seedHash = undefined;
  wallets: BareWallet[];

  constructor(wallets: Array<Partial<BareWallet> & Pick<BareWallet, 'privateKey'>>) {
    super();
    if (!wallets || wallets.length > 1) {
      throw new Error(`Wallets array is expected to have exactly one element, instead got: ${wallets?.length}`);
    }
    this.wallets = wallets.map((wallet) => {
      if (!wallet.privateKey) throw new Error('PrivateKey container is expected to have a wallet with a privateKey');
      return restoreBareWallet(wallet);
    });
  }

  addWallet(): never { throw new Error('PrivateKeyWalletContainer cannot have multiple wallets'); }
}

export class TestPrivateKeyWalletContainer extends PrivateKeyWalletContainer {
  constructor(wallets: BareWallet[]) {
    super(wallets);
    this.wallets = wallets;
  }
}

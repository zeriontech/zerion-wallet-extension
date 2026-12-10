import type { ethers } from 'ethers';
import { immerable } from 'immer';
import { normalizeAddress } from 'src/shared/normalizeAddress';

export interface ExternallyOwnedAccount {
  address: ethers.Wallet['address'];
  name: string | null;
}

export interface Device {
  productId: number;
  vendorId?: number;
  productName?: string;
}

export interface DeviceAccount extends ExternallyOwnedAccount {
  derivationPath: string;
}

abstract class Accounts<T extends { address: string }> {
  abstract wallets: T[];

  toPlainObject() {
    return { ...this };
  }

  getFirstWallet() {
    return this.wallets[0];
  }

  getWalletByAddress(address: string) {
    const wanted = normalizeAddress(address);
    return this.wallets.find((item) => normalizeAddress(item.address) === wanted) ?? null;
  }

  removeWallet(address: string) {
    const item = this.getWalletByAddress(address);
    if (item) this.wallets.splice(this.wallets.indexOf(item), 1);
  }
}

export class ReadonlyAccountContainer extends Accounts<ExternallyOwnedAccount> {
  [immerable] = true;
  provider = null;
  wallets: ExternallyOwnedAccount[];

  constructor(wallets: ExternallyOwnedAccount[]) {
    super();
    this.wallets = wallets;
  }
}

export class DeviceAccountContainer extends Accounts<DeviceAccount> {
  [immerable] = true;
  device: Device;
  provider: string;
  wallets: DeviceAccount[];

  constructor(input: { device: Device; wallets: DeviceAccount[]; provider: string }) {
    super();
    Object.assign(this, input);
    this.device = input.device;
    this.provider = input.provider;
    this.wallets = input.wallets;
  }
}

export type AccountContainer = ReadonlyAccountContainer | DeviceAccountContainer;

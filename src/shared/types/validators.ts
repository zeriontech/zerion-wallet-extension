import { SeedType } from '../SeedType';
import type { MnemonicWalletContainer, PrivateKeyWalletContainer, SignerContainer } from '../../background/Wallet/model/WalletContainer';
import type { AccountContainer, DeviceAccount, DeviceAccountContainer, ExternallyOwnedAccount, ReadonlyAccountContainer } from '../../background/Wallet/model/AccountContainer';
import type { WalletContainer } from '../../background/Wallet/model/types';
import type { BareWallet } from './BareWallet';
export function isSignerContainer(value: WalletContainer): value is SignerContainer { return 'seedType' in value; }
export function isMnemonicContainer(value: WalletContainer): value is MnemonicWalletContainer { return isSignerContainer(value) && value.seedType === SeedType.mnemonic; }
export function isPrivateKeyContainer(value: WalletContainer): value is PrivateKeyWalletContainer { return isSignerContainer(value) && value.seedType === SeedType.privateKey; }
export function isHardwareContainer(value: WalletContainer): value is DeviceAccountContainer { return 'device' in value; }
export function isReadonlyContainer(value: WalletContainer): value is ReadonlyAccountContainer { return 'provider' in value && value.provider == null; }
export function isAccountContainer(value: WalletContainer): value is AccountContainer { return 'provider' in value && !isSignerContainer(value); }
export function isBareWallet(value: WalletContainer['wallets'][number]): value is BareWallet { return 'privateKey' in value; }
export function isDeviceAccount(value: WalletContainer['wallets'][number]): value is DeviceAccount { return 'derivationPath' in value; }
export function isReadonlyAccount(value: WalletContainer['wallets'][number]): value is ExternallyOwnedAccount { return !isBareWallet(value) && !isDeviceAccount(value); }
export function assertSignerContainer(value: WalletContainer): asserts value is SignerContainer { if (!isSignerContainer(value)) throw new Error('Not a WalletContainer'); }
export enum ContainerType { mnemonic, privateKey, hardware, readonly }
export function getContainerType(value: WalletContainer) { if (isMnemonicContainer(value)) return ContainerType.mnemonic; if (isPrivateKeyContainer(value)) return ContainerType.privateKey; if (isHardwareContainer(value)) return ContainerType.hardware; if (isReadonlyContainer(value)) return ContainerType.readonly; throw new Error('Unexpected Container type'); }

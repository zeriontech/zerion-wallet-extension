import type { ExternallyOwnedAccount } from './AccountContainer';
import type { MaskedSignerObject, SignerObject } from './SignerObject';

export interface BareWallet extends ExternallyOwnedAccount, SignerObject {}
export interface BareMnemonicWallet extends BareWallet {
  mnemonic: NonNullable<SignerObject['mnemonic']>;
}
export interface MaskedBareWallet extends ExternallyOwnedAccount, MaskedSignerObject {}

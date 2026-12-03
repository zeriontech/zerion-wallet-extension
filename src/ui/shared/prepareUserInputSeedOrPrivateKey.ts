import { maybeNormalizeSolanaPrivateKey } from 'src/modules/solana/shared';
import { isValidMnemonic } from 'src/shared/validation/wallet';

export function prepareUserInputSeedOrPrivateKey(value: string) {
  const string = (value as string).trim().replace(/\s+/g, ' ');
  // BIP-39 derives the seed from the phrase string itself, so casing changes
  // the derived addresses. EVM derivation (ethers HDNode) lowercases the
  // phrase internally, but Solana derivation (bip39 mnemonicToSeedSync) does
  // not. Normalize once here, before validation, preview, and storage, so
  // every curve derives from the same phrase. Private keys are case-sensitive
  // and are left untouched.
  const normalized = isValidMnemonic(string) ? string.toLowerCase() : string;
  return maybeNormalizeSolanaPrivateKey(normalized);
}

import { maybeNormalizeSolanaPrivateKey } from 'src/modules/solana/shared';
import { isValidMnemonic } from 'src/shared/validation/wallet';
export function prepareUserInputSeedOrPrivateKey(value: string) {
  const cleaned = value.trim().replace(/\s+/g, ' ');
  return maybeNormalizeSolanaPrivateKey(isValidMnemonic(cleaned) ? cleaned.toLowerCase() : cleaned);
}

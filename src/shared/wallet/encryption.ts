import type { SessionCredentials } from '../../background/account/Credentials';
import { decryptObject } from '../../modules/crypto/aes';
import { stableDecryptObject } from '../../modules/crypto/aesStable';
import { getSHA256HexDigest } from '../../modules/crypto/getSHA256HexDigest';
import type { Encrypted, StableEncrypted } from '../../modules/crypto/types';
import { isValidMnemonic } from '../validation/wallet';
export function decryptMnemonic(data: string, credentials: SessionCredentials) {
  const value = JSON.parse(data) as Encrypted | StableEncrypted;
  return 'iv' in value ? decryptObject<string>(credentials.seedPhraseEncryptionKey, value) : stableDecryptObject<string>(credentials.seedPhraseEncryptionKey_deprecated, value);
}
export const isEncryptedMnemonic = (phrase: string) => !isValidMnemonic(phrase);
export async function seedPhraseToHash(phrase: string) { return `1:${await getSHA256HexDigest(`synthwave${phrase}`)}`; }

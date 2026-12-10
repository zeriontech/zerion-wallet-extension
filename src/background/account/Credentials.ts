export interface Credentials {
  id: string;
  encryptionKey: string;
  seedPhraseEncryptionKey_deprecated: CryptoKey | null;
  seedPhraseEncryptionKey: string | null;
}

export interface SessionCredentials extends Credentials {
  seedPhraseEncryptionKey_deprecated: CryptoKey;
  seedPhraseEncryptionKey: string;
}

export function isSessionCredentials(value: Credentials): value is SessionCredentials {
  return Boolean(value.seedPhraseEncryptionKey_deprecated && value.seedPhraseEncryptionKey);
}

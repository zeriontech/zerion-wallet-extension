import {
  arrayBufferToBase64,
  base64ToArrayBuffer,
  createSalt,
  deriveEncryptionKeyFromPRF,
  getRandomUint8Array,
  utf8ToUint8Array,
} from 'src/modules/crypto';
import { accountPublicRPCPort } from 'src/ui/shared/channels';
import { isMacOS } from 'src/ui/shared/isMacos';

export function getPasskeyTitle(): string { return isMacOS() ? 'Touch ID' : 'Passkey Unlock'; }

function prfResult(credential: Credential): ArrayBuffer {
  if (!('getClientExtensionResults' in credential) || typeof credential.getClientExtensionResults !== 'function') {
    throw new Error('Browser does not support WebAuthn extensions. Please update your browser.');
  }
  const result = credential.getClientExtensionResults() as AuthenticationExtensionsClientOutputs & {
    prf?: { results?: { first?: ArrayBuffer } };
  };
  const first = result.prf?.results?.first;
  if (!(first instanceof ArrayBuffer) || first.byteLength === 0) {
    throw new Error(
      'PRF extension is not supported by your authenticator. This feature requires a compatible device with biometric authentication (Touch ID, Face ID, etc.). Please try a different device or use password login instead.',
    );
  }
  return first;
}

function credentialError(prefix: string, unknownMessage: string, error: unknown): never {
  if (!(error instanceof Error)) throw new Error(unknownMessage);
  if (error.name === 'NotAllowedError' || error.message.includes('cancelled')) {
    throw new Error(prefix === 'Failed to create passkey' ? 'Passkey setup was cancelled by user' : 'Authentication was cancelled by user');
  }
  if (prefix === 'Authentication failed' && error.name === 'InvalidStateError') {
    throw new Error('Passkey not found on this device. Please use password login or set up passkey again.');
  }
  throw new Error(`${prefix}: ${error.message}`);
}

export async function setupAccountPasskey(password: string) {
  let supported = false;
  try {
    supported = Boolean(window.PublicKeyCredential) &&
      await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch { supported = false; }
  if (!supported) {
    throw new Error('Your device does not support passkey-based password encryption. Please ensure you are using a compatible browser and have platform authentication (Touch ID) enabled.');
  }
  const salt = createSalt();
  let credential: Credential | null;
  try {
    credential = await navigator.credentials.create({ publicKey: {
      rp: { name: 'Zerion' },
      user: { id: getRandomUint8Array(32), name: 'zerion', displayName: 'Zerion Wallet' },
      pubKeyCredParams: [{ alg: -7, type: 'public-key' }],
      challenge: getRandomUint8Array(32),
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
      extensions: { prf: { eval: { first: utf8ToUint8Array(salt) } } },
    } as PublicKeyCredentialCreationOptions });
  } catch (error) { credentialError('Failed to create passkey', 'Failed to create passkey due to an unknown error', error); }
  if (!credential) throw new Error('Failed to create passkey: No credential returned');
  const rawId = (credential as PublicKeyCredential).rawId;
  const id = rawId && arrayBufferToBase64(rawId);
  if (!id) throw new Error('Failed to get passkey ID from credential');
  const encryptionKey = await deriveEncryptionKeyFromPRF(prfResult(credential), salt);
  return accountPublicRPCPort.request('setPasskey', { password, encryptionKey, id, salt });
}

export async function getPasswordWithPasskey() {
  const data = await accountPublicRPCPort.request<'getPasskeyMeta', undefined, { id: string; salt: string } | null>('getPasskeyMeta', undefined);
  if (!data) throw new Error('No passkey found');
  let credential: Credential | null;
  try {
    credential = await navigator.credentials.get({ publicKey: {
      challenge: getRandomUint8Array(32),
      allowCredentials: [{ id: base64ToArrayBuffer(data.id), type: 'public-key' }],
      extensions: { prf: { eval: { first: utf8ToUint8Array(data.salt) } } },
    } as PublicKeyCredentialRequestOptions });
  } catch (error) { credentialError('Authentication failed', 'Authentication failed due to an unknown error', error); }
  if (!credential) throw new Error('Authentication failed: No credential returned');
  const encryptionKey = await deriveEncryptionKeyFromPRF(prfResult(credential), data.salt);
  return accountPublicRPCPort.request('getPassword', { encryptionKey });
}

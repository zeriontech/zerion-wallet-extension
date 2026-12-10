import { describe, expect, test } from 'vitest';
import { createCryptoKey } from 'src/modules/crypto';
import type { SessionCredentials } from 'src/background/account/Credentials';
import { WalletRecordModel } from 'src/background/Wallet/WalletRecord';
import { MnemonicWalletContainer } from 'src/background/Wallet/model/WalletContainer';
import { WalletOrigin } from 'src/background/Wallet/model/WalletOrigin';
import { decodeMasked } from 'src/shared/wallet/encode-locally';

describe('onboarding wallet lifecycle', () => {
  test('creates, locks, restores, selects, and reveals a mnemonic wallet', async () => {
    const phrase = 'test test test test test test test test test test test junk';
    const password = 'correct horse battery staple';
    const credentials: SessionCredentials = {
      id: 'user-id',
      encryptionKey: 'wallet-record-key',
      seedPhraseEncryptionKey: 'recovery-phrase-key',
      seedPhraseEncryptionKey_deprecated: await createCryptoKey(
        password,
        'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
      ),
    };
    const walletContainer = await MnemonicWalletContainer.create({
      credentials,
      wallets: [
        { mnemonic: { phrase, path: "m/44'/60'/0'/0/0" } },
        { mnemonic: { phrase, path: "m/44'/60'/0'/0/1" } },
      ],
    });

    const firstAddress = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266';
    const secondAddress = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8';
    expect(walletContainer.wallets.map((wallet) => wallet.address)).toEqual([
      firstAddress,
      secondAddress,
    ]);

    const record = WalletRecordModel.createOrUpdateRecord(null, {
      walletContainer,
      groupId: null,
      origin: WalletOrigin.extension,
    });
    expect(record.walletManager.currentAddress).toBe(firstAddress);
    expect(record.walletManager.groups[0].name).toBe('Wallet Group #1');

    const encryptedRecord = await WalletRecordModel.encryptRecord(
      credentials.encryptionKey,
      record,
    );
    await expect(
      WalletRecordModel.decryptAndRestoreRecord(encryptedRecord, {
        ...credentials,
        encryptionKey: 'incorrect-wallet-record-key',
      }),
    ).rejects.toThrow();

    const restored = await WalletRecordModel.decryptAndRestoreRecord(encryptedRecord, credentials);
    const selected = WalletRecordModel.setCurrentAddress(restored, { address: secondAddress });
    expect(selected.walletManager.currentAddress).toBe(secondAddress);

    const group = selected.walletManager.groups[0];
    const recovery = await WalletRecordModel.getRecoveryPhrase(selected, {
      groupId: group.id,
      credentials,
    });
    expect(recovery.path).toBe("m/44'/60'/0'/0/0");
    expect(decodeMasked(recovery.phrase)).toBe(phrase);
  });
});

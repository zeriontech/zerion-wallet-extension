import { nanoid } from 'nanoid';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import type { DeviceAccount } from 'src/shared/types/Device';
import type { IntentMultichain } from 'src/shared/types/Quote';
import type { StringBase64 } from 'src/shared/types/StringBase64';
import { invariant } from 'src/shared/invariant';
import { isDeviceAccount, isReadonlyContainer } from 'src/shared/types/validators';
import { prepareTypedDataForSigning } from 'src/modules/ethereum/message-signing/prepareTypedDataForSigning';
import { IntentSignerSlotError, assertSolSigner, assertSolTransactionSignedBy } from 'src/modules/solana/intentSignerSlots';
import { walletPort } from '../../channels';
import { getWalletGroupByAddress } from '../../requests/getWalletGroupByAddress';
import { getLedgerIframeController } from 'src/ui/hardware-wallet/useLedgerIframeController';
import { hardwareMessageHandler } from 'src/ui/pages/HardwareWalletConnection/shared/messageHandler';
import { signSolanaTransaction } from 'src/ui/pages/HardwareWalletConnection/HardwareSignTransaction/HardwareSignTransaction';

export { IntentSignerSlotError };

async function hardwareSign(wallet: DeviceAccount, intent: IntentMultichain) {
  const controller = getLedgerIframeController();
  invariant(controller, 'Ledger iframe controller not mounted');
  const target = controller.getContentWindow();
  invariant(target, 'Ledger iframe contentWindow not available');
  if (intent.evm) return hardwareMessageHandler.request<string>({ id: nanoid(), method: 'signTypedData_v4', params: { derivationPath: wallet.derivationPath, typedData: prepareTypedDataForSigning(intent.evm) } }, target);
  invariant(intent.solana, 'Intent must carry an evm or solana payload');
  return signSolanaTransaction({ transaction: intent.solana as StringBase64, messageHandler: hardwareMessageHandler, derivationPath: wallet.derivationPath, contentWindow: target });
}

export async function signIntent({ wallet, intent }: { wallet: ExternallyOwnedAccount; intent: IntentMultichain }): Promise<string> {
  const solana = intent.evm ? null : intent.solana;
  if (solana) assertSolSigner(solana, wallet.address);
  let signature: string;
  if (isDeviceAccount(wallet)) signature = await hardwareSign(wallet, intent);
  else {
    const group = await getWalletGroupByAddress(wallet.address);
    if (group && isReadonlyContainer(group.walletContainer)) throw new Error(`Wallet ${wallet.address} is read-only`);
    signature = await walletPort.request<string, { intent: IntentMultichain }, string>('signSwapIntent', { intent });
  }
  if (solana) assertSolTransactionSignedBy(solana, signature, wallet.address);
  return signature;
}

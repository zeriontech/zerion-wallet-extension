import { PortMessageChannel } from 'src/shared/PortMessageChannel';
import { PORT_NAMES } from 'src/shared/portNames';

export async function verifySandbox() {
  const port = new PortMessageChannel({ name: PORT_NAMES.wallet });
  try {
    port.initialize();
    await port.request('uiGetCurrentWallet', undefined);
  } catch {
    return null;
  }
  throw new Error('Ledger code is not sandboxed!');
}

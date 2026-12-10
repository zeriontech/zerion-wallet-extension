import { walletPort } from '../channels';
import { emitter } from '../events';
export async function setCurrentAddress({ address }: { address: string }) { const result = await walletPort.request('setCurrentAddress', { address }); emitter.emit('uiAccountsChanged'); return result; }

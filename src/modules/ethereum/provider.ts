import EventEmitter from 'events';
import { isJsonRpcError, type RequestArguments } from '@walletconnect/jsonrpc-utils';
import { formatJsonRpcRequestPatched } from '../../shared/custom-rpc/formatJsonRpcRequestPatched';
import { InvalidParams, MethodNotImplemented } from '../../shared/errors/errors';
import { isEthereumAddress } from '../../shared/isEthereumAddress';
import { WalletNameFlag } from '../../shared/types/WalletNameFlag';
import type { Connection } from './connection';
export class EthereumProvider extends EventEmitter {
  accounts: string[] = []; chainId = '0x1'; networkVersion = '1'; isZerion = true; isMetaMask?: boolean; _openPromise: Promise<void> | null = null; nonEip6963Request = false;
  _metamask?: { isUnlocked(): boolean; requestBatch(): never };
  prefersOtherWalletStrategy?: (params: { request: RequestArguments & { id?: number }; originalError: Error }) => Promise<unknown>;
  constructor(public connection: Connection) { super(); this.watch(connection); void this.open(); }
  private watch(connection: Connection) {
    connection.on('ethereumEvent', ({ event, value }: { event: string; value: unknown }) => {
      if (event === 'chainChanged' && typeof value === 'string') { if (value === this.chainId) return; this.chainId = value; this.networkVersion = String(parseInt(value,16)); }
      else if (event === 'accountsChanged' && Array.isArray(value)) { const accounts = value as string[]; if (accounts.length === this.accounts.length && accounts.every((item) => this.accounts.includes(item))) return; this.accounts = accounts.length && !isEthereumAddress(accounts[0]) ? [] : accounts; }
      this.emit(event, value);
    });
    connection.on('payload', (payload: any) => this.emit(String(payload?.id), payload));
    connection.on('close', () => this.emit('disconnect'));
  }
  private sendRequest(payload: ReturnType<typeof formatJsonRpcRequestPatched>) { return new Promise<unknown>((resolve, reject) => { const event = String(payload.id), receive = (response: any) => { if (isJsonRpcError(response)) reject(response.error); else resolve(response.result); }; this.once(event, receive); this.connection.send(payload).then((value) => { if (value !== undefined) { this.removeListener(event, receive); resolve(value); } }, (error) => { this.removeListener(event, receive); reject(error); }); }); }
  request = async (request: RequestArguments & { id?: number }): Promise<unknown> => { if (request.method === 'eth_chainId') return this.chainId; if (request.method === 'eth_accounts' && this.accounts.length) return this.accounts; const params = request.method === 'eth_requestAccounts' && this.nonEip6963Request ? [{ ...((request.params as unknown[] || [])[0] as object), nonEip6963Request: true }, ...(request.params as unknown[] || []).slice(1)] : request.params || []; try { if (!this.connection.connected) await this.open(); return await this.sendRequest(formatJsonRpcRequestPatched(request.method, params, request.id)); } catch (originalError) { if (request.method === 'eth_requestAccounts' && this.nonEip6963Request && this.prefersOtherWalletStrategy) return this.prefersOtherWalletStrategy({ request, originalError: originalError as Error }); throw originalError; } };
  markAsMetamask() { this.isMetaMask = true; this._metamask = { isUnlocked: () => true, requestBatch: () => { throw new MethodNotImplemented('_metamask.requestBatch: Not implemented'); } }; }
  unmarkAsMetamask() { this.isMetaMask = false; }
  enable = () => this.request({ method: 'eth_requestAccounts' });
  net_version = () => this.request({ method: 'net_version' });
  sendAsync(payload: unknown, callback: (error: null | Error, result: unknown) => void) { if (Array.isArray(payload)) return Promise.all(payload.map((item) => new Promise((resolve) => this.sendAsync(item, (_error, result) => resolve(result))))).then((result) => callback(null, result)); const request = payload as { id?: number; jsonrpc?: string; method: string; params?: unknown }; return this.request(request).then((result) => callback(null, { ...request, result }), (error) => callback(error as Error, { ...request, error })); }
  send(payload: unknown, callback?: unknown) { if (typeof payload === 'string' && (!callback || Array.isArray(callback))) return this.request({ method: payload, params: callback }).then((result) => ({ id: undefined, jsonrpc: '2.0', result })); if (typeof payload === 'object' && typeof callback === 'function') return this.sendAsync(payload, callback as (error: Error | null, result: unknown) => void); throw new InvalidParams(); }
  isConnected() { return this.connection.connected; }
  open(connection = this.connection) { if (!this._openPromise) this._openPromise = (async () => { if (this.connection !== connection) { if (this.connection.connected) await this.connection.close(); this.connection = connection; this.watch(connection); } if (connection.connected) return; const origin = typeof window === 'undefined' ? '' : window.location.origin; const opening = connection.open(); const [chainId, accounts, flags] = await Promise.all([connection.send<string>(formatJsonRpcRequestPatched('eth_chainId', [])), connection.send<string[]>(formatJsonRpcRequestPatched('eth_accounts', [])), connection.send<WalletNameFlag[]>(formatJsonRpcRequestPatched('wallet_getWalletNameFlags', { origin }))]); await opening; this.chainId = chainId; this.networkVersion = String(parseInt(chainId,16)); this.accounts = accounts; if (flags.includes(WalletNameFlag.isMetaMask)) this.markAsMetamask(); this.emit('connect', { chainId }); })(); return this._openPromise; }
  close() { return this.connection.close(); }
  removeAllListeners(event?: string) { console.warn('ethereum.removeAllListeners() is not part of EIP-1193 standard and you should not rely on it'); return super.removeAllListeners(event); }
}

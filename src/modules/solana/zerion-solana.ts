import EventEmitter from 'events';
import { PublicKey, type SendOptions, type Transaction, type VersionedTransaction } from '@solana/web3.js';
import type { SolanaSignInInput, SolanaSignInOutput } from '@solana/wallet-standard-features';
import { base64ToUint8Array, uint8ArrayToBase64 } from '../crypto/convert';
import { formatJsonRpcRequestPatched } from '../../shared/custom-rpc/formatJsonRpcRequestPatched';
import { invariant } from '../../shared/invariant';
import type { Connection } from '../ethereum/connection';
import { icon } from './icon';
import { isSolanaAddress } from './shared';
import { solFromBase64, solToBase64 } from './transactions/create';
export class ZerionSolana extends EventEmitter {
  name = 'Zerion'; icon = icon; publicKey: PublicKey | null = null;
  constructor(public connection: Connection) { super(); connection.on('ethereumEvent', ({ event, value }) => { if (event !== 'accountsChanged' || !Array.isArray(value)) return; const address = value[0]; const next = typeof address === 'string' && isSolanaAddress(address) ? new PublicKey(address) : null; if (next?.toBase58() !== this.publicKey?.toBase58()) { this.publicKey = next; this.emit('accountChanged'); } }); }
  async connect() { const result = await this.connection.rpcRequest('sol_connect', []) as string[]; invariant(result[0], 'No address returned'); this.publicKey = new PublicKey(result[0]); this.emit('connect'); return { publicKey: this.publicKey }; }
  async disconnect() { await this.connection.rpcRequest('sol_disconnect', []); this.emit('disconnect'); }
  signIn(_input?: SolanaSignInInput): Promise<SolanaSignInOutput> { throw new Error('signIn: Not Implemented'); }
  async signMessage(message: Uint8Array) { const signature = await this.connection.send<string>(formatJsonRpcRequestPatched('sol_signMessage', { messageSerialized: uint8ArrayToBase64(message) })); return { signature: base64ToUint8Array(signature) }; }
  async signTransaction<T extends Transaction | VersionedTransaction>(transaction: T): Promise<T> { const result = await this.connection.rpcRequest('sol_signTransaction', { txBase64: solToBase64(transaction) }) as { tx: any }; return solFromBase64(result.tx) as T; }
  async signAllTransactions<T extends Transaction | VersionedTransaction>(transactions: T[]) { const results = await this.connection.rpcRequest('sol_signAllTransactions', { transactionsBase64: transactions.map((item) => solToBase64(item)) }) as { tx: any }[]; return results.map(({ tx }) => solFromBase64(tx)) as T[]; }
  async signAndSendTransaction<T extends Transaction | VersionedTransaction>(transaction: T, _options?: SendOptions) { const result = await this.connection.rpcRequest('sol_signAndSendTransaction', { txBase64: solToBase64(transaction) }) as { signature: string }; invariant(result.signature, 'signature is expected'); return { signature: result.signature }; }
}

import type { Keypair, VersionedTransaction } from '@solana/web3.js';
import nacl from 'tweetnacl';
import bs58 from 'bs58';
import { invariant } from '../../shared/invariant';
import { SolanaTransactionLegacy, type SolTransaction } from './SolTransaction';
import { solToBase64 } from './transactions/create';
import type { SolSignTransactionResult } from './transactions/SolTransactionResponse';
export class SolanaSigning {
  static signMessage(message: Uint8Array, keypair: Keypair) { return { signature: nacl.sign.detached(message, keypair.secretKey) }; }
  static getTransactionSignature(transaction: SolTransaction) { const signature = transaction instanceof SolanaTransactionLegacy ? transaction.signatures[0]?.signature : (transaction as VersionedTransaction).signatures[0]; return signature ? bs58.encode(signature) : null; }
  static signTransaction(transaction: SolTransaction, keypair: Keypair): SolSignTransactionResult { if (transaction instanceof SolanaTransactionLegacy) transaction.sign(keypair); else transaction.sign([keypair]); const signature = this.getTransactionSignature(transaction); invariant(signature, 'Could not resolve signature of a signed tranasction'); return { signature, publicKey: keypair.publicKey.toBase58(), tx: solToBase64(transaction) }; }
  static signAllTransactions(transactions: SolTransaction[], keypair: Keypair) { return transactions.map((transaction) => this.signTransaction(transaction, keypair)); }
}

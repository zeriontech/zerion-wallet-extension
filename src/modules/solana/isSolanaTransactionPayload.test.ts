import {
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionMessage,
  VersionedTransaction,
} from '@solana/web3.js';
import { isSolanaTransactionPayload } from './isSolanaTransactionPayload';

const payer = Keypair.fromSeed(new Uint8Array(32).fill(1));
const recipient = Keypair.fromSeed(new Uint8Array(32).fill(2)).publicKey;
const blockhash = new PublicKey(new Uint8Array(32).fill(3)).toBase58();
const transfer = SystemProgram.transfer({
  fromPubkey: payer.publicKey,
  toPubkey: recipient,
  lamports: 1,
});

const legacy = new Transaction({ feePayer: payer.publicKey, recentBlockhash: blockhash }).add(
  transfer,
);
const message = new TransactionMessage({
  payerKey: payer.publicKey,
  recentBlockhash: blockhash,
  instructions: [transfer],
});
const versioned = new VersionedTransaction(message.compileToV0Message());
const noInstructions = new TransactionMessage({
  payerKey: payer.publicKey,
  recentBlockhash: blockhash,
  instructions: [],
});

const text = (value: string) => new TextEncoder().encode(value);

describe('isSolanaTransactionPayload', () => {
  test.each<[string, Uint8Array]>([
    ['a legacy message', legacy.serializeMessage()],
    ['a version 0 message', versioned.message.serialize()],
    ['a message without instructions', noInstructions.compileToLegacyMessage().serialize()],
    [
      'an unsigned legacy transaction',
      legacy.serialize({ requireAllSignatures: false, verifySignatures: false }),
    ],
    ['a version 0 transaction', versioned.serialize()],
    ['a message with trailing bytes', Uint8Array.from([...legacy.serializeMessage(), 0, 0])],
    [
      'a message in a newer version',
      Uint8Array.from([0x81, 1, 0, 1, ...new Uint8Array(200).fill(7)]),
    ],
  ])('detects %s', (_name, bytes) => {
    expect(isSolanaTransactionPayload(bytes)).toBe(true);
  });

  test.each<[string, Uint8Array]>([
    ['an empty message', new Uint8Array()],
    ['a short text', text('hello')],
    ['a long text', text('Sign in to example.com with your Solana account.\n'.repeat(60))],
    ['non-Latin text', text('Войти в приложение 你好 🎉 '.repeat(40))],
    ['text that starts with a line break', text(`\n\t${'message '.repeat(200)}`)],
    ['a 32-byte nonce', new Uint8Array(32).fill(1)],
    ['zeros', new Uint8Array(400)],
    ['a truncated message', legacy.serializeMessage().subarray(0, 100)],
  ])('lets %s through', (_name, bytes) => {
    expect(isSolanaTransactionPayload(bytes)).toBe(false);
  });
});

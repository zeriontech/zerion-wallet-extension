import { Keypair } from '@solana/web3.js';
import bs58 from 'bs58';
import * as bip39 from 'bip39';
import { derivePath } from 'ed25519-hd-key';
export function fromSolanaKeypair({ mnemonic, keypair }: { mnemonic: null | { phrase: string; path: string }; keypair: Keypair }) { return { mnemonic, address: keypair.publicKey.toBase58(), privateKey: bs58.encode(keypair.secretKey), name: null }; }
export function fromMnemonicToEd25519(phrase: string, path: string) { const seed = bip39.mnemonicToSeedSync(phrase); return Keypair.fromSeed(derivePath(path, seed.toString('hex')).key); }
export const fromSecretKeyToEd25519 = (secretKey: string) => Keypair.fromSecretKey(bs58.decode(secretKey));

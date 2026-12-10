import { Wallet as EthersWallet } from '@ethersproject/wallet';
import type { BareMnemonicWallet } from '../../background/Wallet/model/BareWallet';
import type { BareWallet } from '../types/BareWallet';
import { fromMnemonicToEd25519, fromSecretKeyToEd25519, fromSolanaKeypair } from '../../modules/solana/keypairs';
import { isSolanaPrivateKey } from '../../modules/solana/shared';
import { invariant } from '../invariant';
import { BLOCKCHAIN_TYPES, type BlockchainType } from './classifiers';
import { getAccountPath, isSolanaPath } from './derivation-paths';
import { assertKnownEcosystems } from './shared';
export function walletToObject(wallet: EthersWallet | BareWallet): BareWallet { return { mnemonic: wallet.mnemonic, privateKey: wallet.privateKey, address: wallet.address, name: wallet instanceof EthersWallet ? null : wallet.name }; }
const fromEthers = (wallet: EthersWallet): BareWallet | BareMnemonicWallet => ({ mnemonic: wallet.mnemonic, privateKey: wallet.privateKey, address: wallet.address, name: null });
export function restoreBareWallet(wallet: Partial<BareWallet>): BareWallet | BareMnemonicWallet { if (wallet.address && wallet.privateKey) return { address: wallet.address, privateKey: wallet.privateKey, mnemonic: wallet.mnemonic || null, name: wallet.name || null }; if (wallet.privateKey) return isSolanaPrivateKey(wallet.privateKey) ? fromSolanaKeypair({ keypair: fromSecretKeyToEd25519(wallet.privateKey), mnemonic: null }) : fromEthers(new EthersWallet(wallet.privateKey)); if (wallet.mnemonic) return isSolanaPath(wallet.mnemonic.path) ? fromSolanaKeypair({ mnemonic: wallet.mnemonic, keypair: fromMnemonicToEd25519(wallet.mnemonic.phrase, wallet.mnemonic.path) }) : fromEthers(EthersWallet.fromMnemonic(wallet.mnemonic.phrase, wallet.mnemonic.path)); return fromEthers(EthersWallet.createRandom()); }
export function generateWalletsForEcosystems(ecosystems: BlockchainType[]): BareMnemonicWallet[] { invariant(ecosystems.length, 'Must provide at least one ecosystem'); assertKnownEcosystems(ecosystems); const evm = EthersWallet.createRandom(), sorted = ecosystems.slice().sort((a,b) => BLOCKCHAIN_TYPES.indexOf(a) - BLOCKCHAIN_TYPES.indexOf(b)); return sorted.map((ecosystem) => ecosystem === 'evm' ? fromEthers(evm) as BareMnemonicWallet : (() => { const mnemonic = { phrase: evm.mnemonic.phrase, path: getAccountPath('solanaBip44Change',0) }; return fromSolanaKeypair({ mnemonic, keypair: fromMnemonicToEd25519(mnemonic.phrase, mnemonic.path) }); })()); }

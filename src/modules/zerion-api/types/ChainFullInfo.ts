import type { Fungible } from './Fungible';
export type ChainSpecification = { eip155?: null | { chainId: number }; solana?: null | { genesisHash: string }; tron?: null | { chainId: number } };
export type ChainExplorer = { name: string; txUrl: string; tokenUrl: string; homeUrl: string; addressUrl: string };
export type ChainFlags = { supportsTrading: boolean; supportsSending: boolean; supportsBridging: boolean; supportsActions: boolean; supportsPositions: boolean; supportsNftPositions: boolean; supportsSponsoredTransactions: boolean; supportsGasPrices: boolean; supportsSimulations: boolean };
export type ChainFullInfo = { id: string; name: string; iconUrl?: string | null; testnet: boolean; specification: ChainSpecification; explorer?: ChainExplorer | null; baseAsset?: Fungible | null; flags: ChainFlags; rpcUrl: string; publicRpcUrl: string };

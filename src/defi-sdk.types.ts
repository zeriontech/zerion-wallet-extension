interface Price { value: number; relative_change_24h: number; changed_at: number }
export interface Asset { id: string; asset_code: string; decimals: number; icon_url: string | null; name: string; price: Price | null; symbol: string; type: string | null; is_displayable: boolean; is_verified: boolean; addresses?: Record<string, string>; implementations?: Record<string, { address: string | null; decimals: number }> }
export type PositionType = 'asset' | 'deposit' | 'loan' | 'reward' | 'staked' | 'locked';
export interface AddressPositionDappInfo { id: string; name: string | null; url: string | null; icon_url: string | null }
export interface AddressPosition { apy: string | null; asset: Asset; chain: string; id: string; included_in_chart: boolean; name: string; parent_id: string | null; protocol: string | null; quantity: string | null; type: PositionType; value: string | null; is_displayable: boolean; dapp: AddressPositionDappInfo | null; encrypted?: boolean }
export interface NFTCollection { id: string; name: string; icon_url?: string | null; [key: string]: unknown }
export interface NFT { id: string; name: string; collection?: NFTCollection; [key: string]: unknown }
export interface AddressNFT extends NFT { address: string; chain: string }
export interface NFTAsset { asset: Asset; quantity?: string; [key: string]: unknown }
export type ActionAsset = Asset | NFTAsset;
export interface AddressAction { id: string; address: string; chain: string; [key: string]: unknown }
export type AddressParams = { address: string } | { addresses: string[] };

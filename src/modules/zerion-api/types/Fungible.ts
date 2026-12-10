export type Fungible = {
  id: string; name: string; symbol: string; iconUrl: string | null; verified: boolean; new: boolean;
  implementations: Record<string, { address: string | null; decimals: number }>;
  meta: { circulatingSupply: number | null; totalSupply: number | null; price: number | null; marketCap: number | null; fullyDilutedValuation: number | null; relativeChange1d: number | null; relativeChange30d: number | null; relativeChange90d: number | null; relativeChange365d: number | null };
};

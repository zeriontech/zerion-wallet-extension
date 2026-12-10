export type Perp = { id: string; name: string; symbol: string; iconUrl: string; verified: boolean; new: boolean; meta: { price: number | null; relativeChange1d: number | null; maxLeverage: number; volume24h: number | null } };
export interface Response { data: { perps?: Perp[]; [key: string]: unknown }; errors?: unknown[] }
export function searchQuery(..._args: unknown[]): Promise<Response> { return Promise.resolve({ data: {} }); }

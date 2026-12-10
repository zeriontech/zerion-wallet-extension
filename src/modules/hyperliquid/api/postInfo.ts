import { HYPERLIQUID_INFO_URL } from '../constants';
export async function postInfo<T>(body: object): Promise<T | null> { const response = await fetch(HYPERLIQUID_INFO_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return response.ok ? response.json() as Promise<T> : null; }

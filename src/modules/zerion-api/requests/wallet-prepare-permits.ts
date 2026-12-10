import type { ClientOptions } from '../shared';
import { CLIENT_DEFAULTS, ZerionHttpClient } from '../shared';
import type { ZerionApiContext } from '../zerion-api-bare';
export interface IntentEVM { types: Record<string, { name: string; type: string }[]>; primaryType: string; domain: { name: string | null; verifyingContract: string | null; salt: string | null; version: string | null; chainId: string | null }; message: Record<string, unknown> }
export interface Permit { chain: string; eip712: IntentEVM; contracts: string[]; expireAt: string }
export interface SignedPermit { address: string; contracts: string[]; expireAt: string; signature: string }
export interface Params { address: string }
export async function walletPreparePermits(this: ZerionApiContext, params: Params, options: ClientOptions = CLIENT_DEFAULTS) {
  const provider = await this.getAddressProviderHeader(params.address);
  try { return await ZerionHttpClient.post<{ data: { permits: Permit[] }; errors?: unknown[] }>({ endpoint: 'wallet/prepare-permits/v1', body: JSON.stringify(params), headers: { 'Zerion-Wallet-Provider': provider }, ...options }, { ...this.getKyOptions(), retry: 0 }); }
  catch (error) { if (error instanceof SyntaxError) return { data: { permits: [] }, errors: undefined }; throw error; }
}

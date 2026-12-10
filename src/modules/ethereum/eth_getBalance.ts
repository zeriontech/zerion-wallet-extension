import { sendRpcRequest } from '../../shared/custom-rpc/rpc-request';
export async function eth_getBalance(url: string, address: string): Promise<string> { const { result } = await sendRpcRequest<string>(url, { method: 'eth_getBalance', params: [address, 'latest'] }); return BigInt(result).toString(); }

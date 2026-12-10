import { omit } from '../../../shared/omit';
import { sendRpcRequest } from '../../../shared/custom-rpc/rpc-request';
import { assignGasPrice } from './gasPrices/assignGasPrice';
import { hasNetworkFee } from './gasPrices/hasNetworkFee';
import { getGas } from './getGas';
import { hexifyTxValues } from './gasPrices/hexifyTxValues';
import { resolveChainId } from './resolveChainId';
import type { IncomingTransaction } from '../types/IncomingTransaction';
import { Networks } from '../../networks/Networks';
import { fetchGasPrice, fetchGasPriceFromNode } from './gasPrices/requests';
import { wrappedGetNetworkById } from './wrappedGetNetworkById';
const rpcUrl = (network: any) => Networks.getNetworkRpcUrlInternal(network);
export async function estimateGasDetailed<T extends IncomingTransaction>(transaction: T, network: any) { const params = omit({ ...hexifyTxValues({ transaction }), chainId: resolveChainId(transaction) }, ['gas','nonce','gasPrice']); let result: string; try { result = (await sendRpcRequest<string>(rpcUrl(network), { method: 'eth_estimateGas', params: [params] })).result; } catch { result = (await sendRpcRequest<string>(rpcUrl(network), { method: 'eth_estimateGas', params: [omit({ ...hexifyTxValues({ transaction, transformEmptyString: true }), chainId: resolveChainId(transaction) }, ['gas','nonce','gasPrice'])] })).result; } const expectedGas = parseInt(result); return { gas: Math.round(expectedGas * 1.1), expectedGas }; }
export const estimateGasForNetwork = async <T extends IncomingTransaction>(transaction: T, network: any) => (await estimateGasDetailed(transaction, network)).gas;
export async function estimateGas(transaction: IncomingTransaction, networks: any) { return estimateGasForNetwork(transaction, networks.getNetworkById(resolveChainId(transaction))); }
export const hasGasEstimation = (transaction: IncomingTransaction) => Boolean(getGas(transaction) && Number(getGas(transaction)) !== 0);
export async function prepareGasAndNetworkFee<T extends IncomingTransaction>(transaction: T, networks: any, gasPriceSource: any) {
  const network = wrappedGetNetworkById(networks, resolveChainId(transaction)) as any;
  const estimate = estimateGasDetailed(transaction, network);
  const gasTask = hasGasEstimation(transaction) ? Promise.race([estimate.catch(() => null), new Promise<null>((resolve) => setTimeout(resolve, 2000))]) : estimate;
  const feeTask = hasNetworkFee(transaction) ? Promise.resolve(null) : gasPriceSource === 'node' ? fetchGasPriceFromNode(network) : fetchGasPrice({ ...gasPriceSource, network });
  const [gasInfo, prices] = await Promise.all([gasTask, feeTask]);
  const result: any = { ...transaction };
  if (gasInfo && (getGas(transaction) == null || gasInfo.gas > Number(getGas(transaction)))) { delete result.gas; result.gasLimit = gasInfo.gas; }
  if (prices) assignGasPrice(result, prices.fast);
  return { transaction: result, expectedGas: gasInfo?.expectedGas ?? null };
}

import { utils } from 'zksync-ethers';
import { invariant } from '../../../shared/invariant';
import { assertProp } from '../../../shared/assert-property';
import { normalizeChainId } from '../../../shared/normalizeChainId';
import { valueToHex } from '../../../shared/units/valueToHex';
import { getGas } from '../transactions/getGas';
import type { IncomingTransaction } from '../types/IncomingTransaction';
import { GAS_PER_PUBDATA_BYTE_DEFAULT } from './constants';
type Client = { paymasterCheckEligibility(params: any, options: any): Promise<any>; getPaymasterParams(params: any, options: any): Promise<any> };
export function adjustedCheckEligibility(params: any, options: { source: 'mainnet' | 'testnet'; apiClient: Client }) { const copy = { ...params }; invariant(getGas(copy), 'Tx param missing: {gas}'); return options.apiClient.paymasterCheckEligibility(copy, { source: options.source }); }
export async function fetchAndAssignPaymaster<T extends IncomingTransaction>(tx: T, { source, apiClient }: { source: 'mainnet' | 'testnet'; apiClient: Client }) { const copy = { ...tx }, gas = getGas(copy); invariant(gas, 'Tx param missing: {gas}'); for (const name of ['from','to','nonce','chainId','maxFeePerGas','maxPriorityFeePerGas'] as const) assertProp(copy, name); const gasPerPubdataByte = GAS_PER_PUBDATA_BYTE_DEFAULT, { data } = await apiClient.getPaymasterParams({ transaction: { from: copy.from, to: copy.to, nonce: valueToHex(copy.nonce), chainId: normalizeChainId(copy.chainId), gas: valueToHex(gas), gasPerPubdataByte, data: valueToHex(copy.data ?? '0x0'), maxFee: valueToHex(copy.maxFeePerGas), maxPriorityFee: valueToHex(copy.maxPriorityFeePerGas), value: valueToHex(copy.value ?? '0x0') } }, { source }); if (!data.eligible || !data.paymasterParams || !data.suggestedGas) return tx; const suggested = valueToHex(data.suggestedGas); return { ...copy, type: utils.EIP712_TX_TYPE, gas: suggested, gasLimit: suggested, customData: { paymasterParams: data.paymasterParams, gasPerPubdata: gasPerPubdataByte } }; }

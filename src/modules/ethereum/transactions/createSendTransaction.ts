import { Interface, toBeHex } from 'ethers';
import { invariant } from '../../../shared/invariant';
import type { IncomingTransaction } from '../types/IncomingTransaction';
export const toEthersV5CompatibleHexValue = (value: string | number) => toBeHex(value).replace(/^0x0(?=\w)/, '0x');
export interface SendTransactionParams { tokenInterface: 'erc20' | 'native'; inputToken: string | null; from: string; to: string; value: string; chainId: string }
export type SendTransaction = IncomingTransaction & { from: string; to: string; data: string; chainId: string };
const token = new Interface(['function transfer(address to,uint256 amount)']);
export function createSendNativeOrContractTransaction({ tokenInterface, inputToken, from, to, value, chainId }: SendTransactionParams): SendTransaction {
  const amount = toEthersV5CompatibleHexValue(value);
  if (tokenInterface === 'native') return { from, to, value: amount, chainId, data: '0x' };
  invariant(inputToken, 'inputToken value is required for erc-20 tokens');
  return { from, to: inputToken, data: token.encodeFunctionData('transfer', [to, amount]), chainId };
}

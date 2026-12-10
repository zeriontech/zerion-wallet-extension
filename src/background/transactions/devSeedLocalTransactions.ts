import { ethers } from 'ethers';
import type { TransactionObject } from '../../modules/ethereum/transactions/types';
export const DEV_SEED_INITIATOR = 'dev-menu:seed-local-transactions';
const chains = [1, 8453, 42161, 10];
const tokenAddresses = ['0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48','0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913','0xaf88d065e77c8cC2239327C5EDb3A432268e5831','0x4200000000000000000000000000000000000042'];
const token = new ethers.Interface(['function transfer(address,uint256)','function approve(address,uint256)']);
export function createSeedTransactions({ address, count, now = Date.now() }: { address: string; count: number; now?: number }): TransactionObject[] {
  return Array.from({ length: count }, (_, index) => {
    const hash = ethers.hexlify(ethers.randomBytes(32)), receiver = '0x000000000000000000000000000000000000dEaD', kind = index % 3, amount = BigInt(index % 97 + 1) * 10n ** 15n, to = kind ? tokenAddresses[index % tokenAddresses.length] : receiver;
    const data = kind === 1 ? token.encodeFunctionData('transfer',[receiver,amount]) : kind === 2 ? token.encodeFunctionData('approve',['0x3fC91A3afd70395Cd496C647d5a6CC9D4B2b7FAD',amount]) : '0x';
    return { hash, timestamp: now - index * 60000, initiator: DEV_SEED_INITIATOR, transaction: { hash, from: address, to, nonce: 0, chainId: chains[index % chains.length], data, value: kind ? '0' : String(amount), gasLimit: '100000', maxFeePerGas: '1000000000', maxPriorityFeePerGas: '1000000', type: 2 }, receipt: { from: address, to, contractAddress: '0x', blockHash: ethers.hexlify(ethers.randomBytes(32)), transactionHash: hash, blockNumber: 1, type: 2, status: 1 } } as TransactionObject;
  });
}

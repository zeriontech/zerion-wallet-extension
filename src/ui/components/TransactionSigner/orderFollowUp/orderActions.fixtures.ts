import type {
  OrderActionState,
  OrderActionWire,
} from 'src/modules/zerion-api/requests/transaction-get-order-status';
import type {
  ActionChain,
  ActionType,
  Transfer,
} from 'src/modules/zerion-api/requests/wallet-get-actions';
import type { Fungible } from 'src/modules/zerion-api/types/Fungible';

export const OWNER = '0x42b9df65b219b3dd36ff330a4dd8f327a6ada990';
export const CREATED_AT_S = 1_760_529_600;
const chains = {
  ethereum: {
    id: 'ethereum',
    name: 'Ethereum',
    iconUrl: 'https://chain-icons.s3.amazonaws.com/ethereum.png',
  },
  base: { id: 'base', name: 'Base', iconUrl: 'https://chain-icons.s3.amazonaws.com/base.png' },
  arbitrum: {
    id: 'arbitrum',
    name: 'Arbitrum',
    iconUrl: 'https://chain-icons.s3.amazonaws.com/arbitrum.png',
  },
} as Record<string, ActionChain>;
const USDC = {
  id: '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48',
  name: 'USD Coin',
  symbol: 'USDC',
  iconUrl: 'https://token-icons.s3.amazonaws.com/0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48.png',
} as Fungible;
const CUSDC = {
  id: '0xe978f22157048e5db8e5d07971376e86671672b2',
  name: 'Confidential USD Coin',
  symbol: 'cUSDC',
  iconUrl: 'https://token-icons.s3.amazonaws.com/0xe978f22157048e5db8e5d07971376e86671672b2.png',
} as Fungible;
function transfer(fungible: Fungible, direction: 'in' | 'out', quantity: string): Transfer {
  return {
    direction,
    amount: { currency: 'usd', quantity, value: Number(quantity), usdValue: Number(quantity) },
    fungible,
    nft: null,
  };
}
function action({
  id,
  state,
  value,
  displayValue,
  chain,
  hash,
  transfers,
  availableAt,
}: {
  id: string;
  state: OrderActionState;
  value: ActionType;
  displayValue: string;
  chain: ActionChain;
  hash: string | null;
  transfers: Transfer[];
  availableAt?: number;
}): OrderActionWire {
  const type = { value, displayValue },
    content = { transfers, approvals: null };
  return {
    address: OWNER,
    id,
    timestamp: CREATED_AT_S,
    type,
    label: null,
    fee: null,
    refund: null,
    transaction: null,
    content,
    acts: [
      {
        type,
        label: null,
        content,
        rate: null,
        transaction: hash ? { chain, hash, explorerUrl: `https://etherscan.io/tx/${hash}` } : null,
      },
    ],
    ...(availableAt === undefined ? {} : { availableAt }),
    state,
  };
}
export const ZAMA_UNWRAP_MINED = action({
  id: 'zama:0x7c41e0b2:unwrap',
  state: 'mined',
  value: 'withdraw',
  displayValue: 'Withdraw',
  chain: chains.ethereum,
  hash: `0x${'7c41e0b2'.repeat(8)}`,
  transfers: [transfer(CUSDC, 'out', '250')],
});
export function zamaClaimUnsigned(availableAt?: number) {
  return action({
    id: 'zama:0x7c41e0b2:finalize',
    state: 'unsigned',
    value: 'claim',
    displayValue: 'Claim',
    chain: chains.ethereum,
    hash: null,
    transfers: [transfer(USDC, 'in', '250')],
    availableAt,
  });
}
export const BRIDGE_SOURCE_MINED = action({
  id: 'relay:0x3e9a51d0:source',
  state: 'mined',
  value: 'send',
  displayValue: 'Send',
  chain: chains.base,
  hash: `0x${'3e9a51d0'.repeat(8)}`,
  transfers: [transfer(USDC, 'out', '100')],
});
export const BRIDGE_DESTINATION_PENDING = action({
  id: 'relay:0x3e9a51d0:destination',
  state: 'pending',
  value: 'receive',
  displayValue: 'Receive',
  chain: chains.arbitrum,
  hash: `0x${'b2d4f6a8'.repeat(8)}`,
  transfers: [transfer(USDC, 'in', '99.82')],
});
export const BRIDGE_DESTINATION_MINED: OrderActionWire = {
  ...BRIDGE_DESTINATION_PENDING,
  state: 'mined',
};

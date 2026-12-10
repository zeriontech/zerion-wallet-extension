import type {
  ActionChain,
  PendingActionWire,
} from 'src/modules/zerion-api/requests/wallet-get-actions';

const base: ActionChain = {
  id: 'base',
  name: 'Base',
  iconUrl: 'https://chain-icons.s3.amazonaws.com/base.png',
};
const arbitrum: ActionChain = {
  id: 'arbitrum',
  name: 'Arbitrum',
  iconUrl: 'https://chain-icons.s3.amazonaws.com/arbitrum.png',
};
const hash = `0x${'5e7a'.repeat(16)}`;

export function createFakePendingLists(
  address: string,
  nowMs: number,
): { pending: PendingActionWire[]; unsigned: PendingActionWire[] } {
  const now = Math.floor(nowMs / 1_000);
  const create = (
    n: number,
    type: PendingActionWire['type'],
    options: {
      chain?: ActionChain;
      hash?: string;
      status?: string;
      timestamp?: number;
      availableAt?: number;
    } = {},
  ): PendingActionWire => ({
    address,
    id: `fake-${n}`,
    timestamp: options.timestamp ?? now - n * 60,
    status: options.status ?? null,
    type,
    label: null,
    fee: null,
    refund: null,
    transaction: null,
    content: { transfers: null, approvals: null },
    acts: [
      {
        type,
        label: null,
        content: { transfers: null, approvals: null },
        rate: null,
        status: '',
        transaction: {
          chain: options.chain ?? base,
          hash: options.hash ?? '',
          explorerUrl: null,
        },
      },
    ],
    ...(options.availableAt === undefined ? {} : { availableAt: options.availableAt }),
  });
  const receive = { value: 'receive', displayValue: 'Receive' } as const;
  const trade = { value: 'trade', displayValue: 'Trade' } as const;
  const send = { value: 'send', displayValue: 'Send' } as const;
  return {
    pending: [
      create(1, receive),
      create(2, trade),
      create(3, send, { hash }),
      create(7, trade, { status: 'confirmed' }),
    ],
    unsigned: [
      create(4, send, { availableAt: now + 7_200 }),
      create(5, receive, { chain: arbitrum, timestamp: now - 30 * 86_400 }),
      create(6, trade, { availableAt: now - 60 }),
    ],
  };
}

import { prepareTransaction } from 'src/modules/ethereum/transactions/prepareTransaction';
import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.client';
import { interpretTransactions } from './interpret';

vi.mock('src/modules/zerion-api/zerion-api.client', () => ({
  ZerionAPI: { walletSimulateTransactions: vi.fn(async () => null) },
}));

const CALL_A = '0xa9059cbb000000000000000000000000000000000000000000000000000000000000aaaa';
const CALL_B = '0xa9059cbb000000000000000000000000000000000000000000000000000000000000bbbb';

const base = {
  from: '0x0000000000000000000000000000000000000001',
  to: '0x0000000000000000000000000000000000000002',
  chainId: '0x1',
  nonce: 7,
  gas: '0x5208',
  value: '0x1',
  maxFeePerGas: '0x2',
  maxPriorityFeePerGas: '0x1',
};

async function simulate(evm: Record<string, unknown>) {
  vi.mocked(ZerionAPI.walletSimulateTransactions).mockClear();
  await interpretTransactions(
    {
      address: base.from,
      chain: 'ethereum',
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      transactions: [{ evm: evm as any }],
      origin: 'https://example.org',
      currency: 'usd',
    },
    { source: 'mainnet' },
  );
  const [payload] = vi.mocked(ZerionAPI.walletSimulateTransactions).mock.calls[0];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return payload.transactions[0].evm as any;
}

/** Fields that decide what a transaction does, as opposed to what it costs or how it is encoded */
const CONTENT_FIELDS = ['to', 'data', 'value', 'accessList', 'authorizationList'] as const;

describe('the simulated transaction is the transaction that is signed', () => {
  test.each([
    ['plain call', { ...base, data: CALL_A }],
    ['call with a field the signer does not use', { ...base, data: CALL_A, input: CALL_B }],
    ['call data only in a field the signer does not use', { ...base, input: CALL_B }],
    ['access list', { ...base, data: CALL_A, accessList: [{ address: base.to, storageKeys: [] }] }],
    ['unknown fields', { ...base, data: CALL_A, foo: 'bar', blobVersionedHashes: ['0x01'] }],
  ])('%s', async (_name, evm) => {
    const simulated = await simulate(evm);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const signed = prepareTransaction(evm as any) as Record<string, unknown>;
    for (const field of CONTENT_FIELDS) {
      if (field === 'data') {
        expect(simulated.data).toBe(signed.data ?? '0x');
      } else {
        expect(simulated[field]).toEqual(signed[field]);
      }
    }
    expect(Number(simulated.chainId)).toBe(Number(signed.chainId));
    expect(Number(simulated.type)).toBe(2);
    expect(simulated.from).toBe(signed.from);
  });

  test('nothing is simulated that the signer would not sign', async () => {
    const simulated = await simulate({ ...base, data: CALL_A, input: CALL_B, foo: 'bar' });
    expect(simulated).not.toHaveProperty('input');
    expect(simulated).not.toHaveProperty('foo');
    expect(JSON.stringify(simulated)).not.toContain('bbbb');
  });
});

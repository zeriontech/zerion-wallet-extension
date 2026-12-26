import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import { signRegularOrPaymasterTx } from './HardwareSignTransaction';

vi.mock('src/background/constants', () => import('src/background/constants.mock'));
vi.mock('webextension-polyfill', () => ({ default: {} }));
vi.mock('src/ui/shared/channels', () => ({ walletPort: {}, windowPort: {} }));
vi.mock('src/ui/hardware-wallet/useLedgerIframeController', () => ({}));
vi.mock('src/modules/networks/networks-store.client', () => ({}));
vi.mock(
  'src/modules/ethereum/transactions/getBestKnownTransactionCount/uiGetBestKnownTransactionCount',
  () => ({}),
);
vi.mock('@zeriontech/hardware-wallet-connection', () => ({}));
vi.mock('../shared/messageHandler', () => ({ hardwareMessageHandler: {} }));

const transaction = {
  type: 113,
  from: '0x0000000000000000000000000000000000000001',
  to: '0x0000000000000000000000000000000000000002',
  chainId: 324,
  nonce: 0,
  gasLimit: '0x5208',
  maxFeePerGas: '0x10',
  maxPriorityFeePerGas: '0x0',
  customData: {
    paymasterParams: {
      paymaster: '0x0000000000000000000000000000000000000003',
      paymasterInput: '0x',
    },
  },
};

function sign(params: { supported: boolean; isZerionOriginated: boolean; tx?: object }) {
  const request = vi.fn(async ({ method }: { method: string }) =>
    method === 'signTypedData_v4'
      ? `0x${'11'.repeat(32)}${'22'.repeat(32)}1b`
      : { serialized: '0xregular' },
  );
  const result = signRegularOrPaymasterTx({
    messageHandler: { request } as never,
    transaction: params.tx ?? transaction,
    network: {
      id: 'zksync-era',
      flags: { supportsSponsoredTransactions: params.supported },
    } as NetworkInfo,
    isZerionOriginated: params.isZerionOriginated,
    derivationPath: "m/44'/60'/0'/0/0",
    contentWindow: {} as Window,
  });
  return { request, result };
}

describe('signRegularOrPaymasterTx', () => {
  test.each([
    { supported: true, isZerionOriginated: false },
    { supported: false, isZerionOriginated: true },
  ])('never asks the device to sign when %o', async (params) => {
    const { request, result } = sign(params);
    await expect(result).rejects.toThrow(/paymaster/i);
    expect(request).not.toHaveBeenCalled();
  });

  test('signs typed data for a transaction Zerion sponsors', async () => {
    const { request, result } = sign({ supported: true, isZerionOriginated: true });
    await expect(result).resolves.toEqual({ serialized: expect.stringMatching(/^0x71/) });
    expect(request.mock.calls[0][0].method).toBe('signTypedData_v4');
  });

  test('signs a normal transaction from a site as a regular transaction', async () => {
    const { request, result } = sign({
      supported: false,
      isZerionOriginated: false,
      tx: { ...transaction, type: 2, customData: undefined },
    });
    await expect(result).resolves.toEqual({ serialized: '0xregular' });
    expect(request.mock.calls[0][0].method).toBe('signTransaction');
  });
});

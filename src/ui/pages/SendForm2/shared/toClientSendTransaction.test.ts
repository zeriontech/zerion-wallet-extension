import type { Transaction } from 'ethers';
import { createSendNativeOrContractTransaction } from 'src/modules/ethereum/transactions/createSendTransaction';
import type { ChainGasPrice } from 'src/modules/ethereum/transactions/gasPrices/types';
import type { NodeKind } from 'src/modules/ethereum/transactions/signOffline.fixtures';
import {
  OFFLINE_SIGNER_ADDRESS,
  signOffline,
} from 'src/modules/ethereum/transactions/signOffline.fixtures';
import type {
  IncomingTransaction,
  IncomingTransactionWithChainId,
} from 'src/modules/ethereum/types/IncomingTransaction';
import { invariant } from 'src/shared/invariant';
import type { TransactionEVM, TransactionMultichainBackend } from 'src/shared/types/Quote';
import type { CustomConfiguration, EIP1559 } from 'src/shared/types/TransactionConfiguration';
import {
  DEFAULT_CONFIGURATION,
  applyConfiguration,
} from 'src/ui/pages/SendTransaction/TransactionConfiguration/applyConfiguration';
import { toBackendEvm, toBackendTransaction } from './toBackendTransaction';
import { toClientSendTransaction } from './toClientSendTransaction';

/**
 * Drives a prepared send through everything between "quote ready" and the
 * signer: the local prep path's backend-shape conversion (`toBackendTransaction`),
 * the sign-time conversion and fee override (`toClientSendTransaction`), and the
 * background's `prepareTransaction` plus ethers' populate/sign (`signOffline`).
 */

const CHAIN_ID = '0x1079'; // Tempo, 4217
const RECEIVER = '0x3a37ea103a62ef390580241268cd8cc00a3e15e5';
const TOKEN = '0x20c000000000000000000000b9537d11c60e8b50';
const GAS = 100_000n;

type Fee = { gasPrice: bigint } | EIP1559;

function speed(fee: Fee): ChainGasPrice['fast'] {
  return {
    classic: 'gasPrice' in fee ? Number(fee.gasPrice) : null,
    eip1559: 'gasPrice' in fee ? null : { ...fee, baseFee: fee.maxFee - fee.priorityFee },
    optimistic: null,
    eta: null,
  };
}

/** A chain's fee presets and the node behind it */
const CHAINS: Record<NodeKind, { fast: Fee; average: Fee }> = {
  eip1559: { fast: { maxFee: 500, priorityFee: 50 }, average: { maxFee: 450, priorityFee: 40 } },
  classic: { fast: { gasPrice: 300n }, average: { gasPrice: 250n } },
};

function chainGasPrices(chain: NodeKind): ChainGasPrice {
  return { fast: speed(CHAINS[chain].fast), average: speed(CHAINS[chain].average) };
}

/** Prepared sends as the backend `transaction/get-send` could return them */
const BACKEND_FEES = {
  'type 0x2, eip1559 fees': { type: '0x2', fee: { maxFee: 200, priorityFee: 10 } },
  'type 0x0, classic fee': { type: '0x0', fee: { gasPrice: 100n } },
  'type 0x1, classic fee': { type: '0x1', fee: { gasPrice: 100n } },
  'type 0x0, eip1559 fees': { type: '0x0', fee: { maxFee: 200, priorityFee: 10 } },
  'type 0x2, classic fee': { type: '0x2', fee: { gasPrice: 100n } },
} satisfies Record<string, { type: string; fee: Fee }>;

type Source = 'local prep path' | keyof typeof BACKEND_FEES;

const SOURCES: Source[] = [
  'local prep path',
  ...(Object.keys(BACKEND_FEES) as Array<keyof typeof BACKEND_FEES>),
];

function backendTx(source: keyof typeof BACKEND_FEES): TransactionEVM {
  const { type, fee } = BACKEND_FEES[source];
  return {
    type,
    from: OFFLINE_SIGNER_ADDRESS,
    to: TOKEN,
    nonce: '0x7',
    chainId: CHAIN_ID,
    gas: `0x${GAS.toString(16)}`,
    gasPrice: 'gasPrice' in fee ? `0x${fee.gasPrice.toString(16)}` : null,
    maxFee: 'gasPrice' in fee ? null : `0x${fee.maxFee.toString(16)}`,
    maxPriorityFee: 'gasPrice' in fee ? null : `0x${fee.priorityFee.toString(16)}`,
    value: '0x0',
    data: '0x',
    customData: null,
  };
}

/**
 * The local prep path (`prepareSendData`) for a chain without backend sending:
 * the same transfer, gas and fast-preset `applyConfiguration` calls
 */
function localPreparedTx(chain: NodeKind): TransactionMultichainBackend {
  let tx: IncomingTransactionWithChainId = createSendNativeOrContractTransaction({
    chainId: CHAIN_ID,
    from: OFFLINE_SIGNER_ADDRESS,
    to: RECEIVER,
    inputToken: TOKEN,
    tokenInterface: 'erc20',
    value: '2000000',
  });
  tx = { ...tx, gas: `0x${GAS.toString(16)}`, gasLimit: `0x${GAS.toString(16)}` };
  tx = applyConfiguration(tx, { ...DEFAULT_CONFIGURATION, nonce: '7' }, chainGasPrices(chain));
  return toBackendTransaction({ evm: tx });
}

const CUSTOM_GAS_LIMIT = 30_000n;
const CUSTOM_1559: EIP1559 = { maxFee: 700, priorityFee: 70 };
const CUSTOM_CLASSIC = 600;

function configuration(networkFee: Partial<CustomConfiguration['networkFee']>) {
  return {
    ...DEFAULT_CONFIGURATION,
    networkFee: { ...DEFAULT_CONFIGURATION.networkFee, ...networkFee },
  };
}

/** What the user did with the network fee, and the fee they should then pay */
const OVERRIDES = {
  none: {
    hasNetworkFeeOverride: false,
    configuration: DEFAULT_CONFIGURATION,
    fee: (chain: NodeKind, source: Source) =>
      source === 'local prep path' ? CHAINS[chain].fast : BACKEND_FEES[source].fee,
    gas: GAS,
  },
  'average preset': {
    hasNetworkFeeOverride: true,
    configuration: configuration({ speed: 'average' }),
    fee: (chain: NodeKind) => CHAINS[chain].average,
    gas: GAS,
  },
  'custom gas limit': {
    hasNetworkFeeOverride: true,
    configuration: configuration({ speed: 'custom', gasLimit: String(CUSTOM_GAS_LIMIT) }),
    fee: (chain: NodeKind) => CHAINS[chain].fast,
    gas: CUSTOM_GAS_LIMIT,
  },
  'custom eip1559 fees': {
    hasNetworkFeeOverride: true,
    configuration: configuration({ speed: 'custom', custom1559GasPrice: CUSTOM_1559 }),
    fee: () => CUSTOM_1559,
    gas: GAS,
  },
  'custom classic fee': {
    hasNetworkFeeOverride: true,
    configuration: configuration({ speed: 'custom', customClassicGasPrice: CUSTOM_CLASSIC }),
    fee: () => ({ gasPrice: BigInt(CUSTOM_CLASSIC) }),
    gas: GAS,
  },
} satisfies Record<
  string,
  {
    hasNetworkFeeOverride: boolean;
    configuration: CustomConfiguration;
    fee: (chain: NodeKind, source: Source) => Fee;
    gas: bigint;
  }
>;

type Override = keyof typeof OVERRIDES;

/**
 * A gas price is charged either as a legacy `gasPrice` or, when ethers
 * upgrades an untyped transaction on an EIP-1559 node, as an equal max fee
 * and tip; both cap the price per gas at the same value
 */
function expectFee(signed: Transaction, fee: Fee) {
  if ('gasPrice' in fee) {
    if (signed.type === 2) {
      expect(signed.maxFeePerGas).toBe(fee.gasPrice);
      expect(signed.maxPriorityFeePerGas).toBe(fee.gasPrice);
    } else {
      expect(signed.gasPrice).toBe(fee.gasPrice);
    }
  } else {
    expect(signed.type).toBe(2);
    expect(signed.maxFeePerGas).toBe(BigInt(fee.maxFee));
    expect(signed.maxPriorityFeePerGas).toBe(BigInt(fee.priorityFee));
  }
}

const MATRIX = (Object.keys(CHAINS) as NodeKind[]).flatMap((chain) =>
  SOURCES.flatMap((source) =>
    (Object.keys(OVERRIDES) as Override[]).map(
      (override) => [chain, source, override] as [NodeKind, Source, Override],
    ),
  ),
);

describe('a prepared send reaches the signer with the fee the user chose', () => {
  test('the matrix covers 2 chains × 6 sources × 5 fee overrides', () => {
    expect(MATRIX).toHaveLength(60);
    expect(new Set(MATRIX.map((row) => row.join('/'))).size).toBe(60);
  });

  test.each(MATRIX)('%s chain, %s, fee override: %s', async (chain, source, override) => {
    const { hasNetworkFeeOverride, configuration, fee, gas } = OVERRIDES[override];
    const prepared =
      source === 'local prep path'
        ? localPreparedTx(chain)
        : { evm: backendTx(source), solana: null };

    const clientTx = toClientSendTransaction(prepared, {
      hasNetworkFeeOverride,
      configuration,
      gasPrices: chainGasPrices(chain),
    });
    invariant(clientTx?.evm, 'Expected an EVM transaction');
    const signed = await signOffline(clientTx.evm, { node: chain });

    expectFee(signed, fee(chain, source));
    expect(signed.gasLimit).toBe(gas);
    expect(signed.chainId).toBe(4217n);
    expect(signed.nonce).toBe(7);
  });
});

describe('toBackendEvm', () => {
  // [client type, client fees, backend type]
  test.each([
    [undefined, 'eip1559', '0x2'],
    [undefined, 'classic', '0x0'],
    [undefined, 'none', '0x0'],
    [0, 'classic', '0x0'],
    [1, 'classic', '0x1'],
    [2, 'eip1559', '0x2'],
    [4, 'eip1559', '0x4'],
  ] as const)('type %s with %s fees → %s', (type, fees, backendType) => {
    const tx: IncomingTransaction = { chainId: CHAIN_ID, from: OFFLINE_SIGNER_ADDRESS, type };
    if (fees === 'eip1559') {
      tx.maxFeePerGas = '0xc8';
      tx.maxPriorityFeePerGas = '0xa';
    } else if (fees === 'classic') {
      tx.gasPrice = '0x64';
    }
    expect(toBackendEvm(tx).type).toBe(backendType);
  });
});

import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { networksFallbackInfo } from 'src/modules/networks/networks-fallback';
import { BaseEthTopUp, getBaseEthBalance, resolveLocalBaseEthTarget } from './BaseEthTopUp';
import { exceedsBalance } from './exceedsBalance';
import { resolveSendTopUpTarget } from './resolveSendTopUpTarget';
import type { SendFormState2 } from './types';

const base = networksFallbackInfo.find((network) => network.id === 'base')!;
const watch = { name: null, address: '0x2222222222222222222222222222222222222222' };
const wallet = { ...watch, derivationPath: "m/44'/60'/0'/0/0" };

function resolve(code: number, inputFungibleId: string, hint = 1) {
  return resolveSendTopUpTarget({
    error: { code, hint, message: 'Insufficient balance' },
    formState: { inputChain: 'base', inputFungibleId },
    baseAssetId: base.baseAsset?.id ?? null,
  });
}

function render(overrides: Partial<React.ComponentProps<typeof BaseEthTopUp>> = {}) {
  return renderToStaticMarkup(
    <BaseEthTopUp
      wallet={wallet}
      network={base}
      nativeBalance="0.001"
      depositTarget={resolve(2, 'usdc')}
      {...overrides}
    />,
  );
}

describe('Base ETH send top-up', () => {
  const transfer: SendFormState2 = {
    inputChain: 'base',
    inputFungibleId: 'eth',
    inputAmount: '0.002',
    to: '0x1111111111111111111111111111111111111111',
  };

  const holding = {
    chain: { id: 'base' },
    fungible: base.baseAsset!,
    amount: { quantity: '0' },
  };

  type Positions = Parameters<typeof resolveLocalBaseEthTarget>[0]['positions'];
  function local(
    formState = transfer,
    balanceQuantity: string | null = '0.001',
    pending = false,
    positions: Positions = balanceQuantity === null
      ? []
      : [{ ...holding, amount: { quantity: balanceQuantity } }],
  ) {
    const target = resolveLocalBaseEthTarget({
      formState,
      positions,
      exceedsBalance: exceedsBalance({ formState, inputPrice: 2000, balanceQuantity }),
      amountEditPending: pending,
    });
    return target ? render(target) : '';
  }

  it('handles local overdraw before a quote exists without exposing transfer details', () => {
    expect(local()).toBe(render({ depositTarget: resolve(1, 'eth') }));
    expect(local({ ...transfer, inputKind: 'currency', inputAmount: '4' })).toBe(local());
    expect(local()).not.toContain(transfer.to!);
    expect(local()).not.toContain(transfer.inputAmount!);
    expect(local(transfer, '0')).toContain('Bridge ETH from Arbitrum');
    expect(local(transfer, '0')).not.toContain('/swap/');
  });

  it('waits for a settled, valid Base ETH transfer with a known shortfall', () => {
    expect(local(transfer, '0.002')).toBe('');
    expect(local(transfer, null)).toBe('');
    expect(local(transfer, '0', true)).toBe('');
    for (const changes of [
      { inputChain: 'ethereum' },
      { inputFungibleId: 'usdc' },
      { data: '0x1234' },
      { nftId: 'base:contract:1', nftAmount: '2' },
      { to: undefined },
      { to: 'invalid' },
      { to: '0x' + '0'.repeat(40) },
    ]) {
      expect(local({ ...transfer, ...changes })).toBe('');
    }
  });

  it('distinguishes real zero ETH from the synthetic zero used for missing positions', () => {
    expect(local(transfer, '0', false, [holding])).toContain('Bridge ETH from Arbitrum');
    expect(local(transfer, '0', false, [])).toBe('');
    for (const changes of [
      { amount: { quantity: '0', encrypted: true } },
      { chain: { id: 'ethereum' } },
      { fungible: { ...holding.fungible, id: 'usdc' } },
      { fungible: { ...holding.fungible, implementations: {} } },
    ]) {
      expect(local(transfer, '0', false, [{ ...holding, ...changes }])).toBe('');
    }
    for (const quantity of ['-1', '1e-4', '0x0', '.001', '0.0000000000000000001']) {
      expect(local(transfer, quantity)).toBe('');
    }
  });

  it('keeps only bridges for a server hint without a valid native Base ETH holding', () => {
    const positive = { ...holding, amount: { quantity: '0.001' } };
    const native = holding.fungible.implementations.base!;
    const invalid: Array<typeof holding.fungible.implementations> = [
      {},
      { base: { ...native, address: watch.address } },
      { base: { ...native, decimals: 6 } },
    ];
    for (const implementations of invalid) {
      const fungible = { ...positive.fungible, implementations };
      const nativeBalance = getBaseEthBalance([{ ...positive, fungible }]);
      expect(nativeBalance).toBeUndefined();
      const html = render({ nativeBalance });
      expect(html).toContain('Bridge ETH from Arbitrum');
      expect(html).toContain('Bridge Solana USDC to Base ETH');
      expect(html).not.toContain('/swap/');
    }
    expect(render({ nativeBalance: getBaseEthBalance([positive]) })).toContain('Swap USDC');
  });

  it('offers only fixed external routes for a gas or native balance shortfall', () => {
    const html = render();
    expect(render({ depositTarget: resolve(1, 'eth') })).toBe(html);
    expect(html).toContain('<details');
    expect(html).not.toContain('open=""');
    expect(html).not.toContain(wallet.address);
    expect(html.match(/href="[^"]+"/g)).toEqual([
      'href="https://www.bitpont.com/bridge/arbitrum/eth/base/eth/#bridgeTicket"',
      'href="https://www.bitpont.com/bridge/solana/usdc/base/eth/#bridgeTicket"',
      'href="https://www.bitpont.com/swap/base/usdc/eth/#swap-workspace"',
    ]);
    expect(html.match(/rel="noopener noreferrer"/g)).toHaveLength(3);
    expect(html.match(/referrerpolicy="no-referrer"/gi)).toHaveLength(3);
    expect(html.match(/target="_blank"/g)).toHaveLength(3);
    expect(html).toContain('may charge a fee');
    expect(html).toContain('requires ETH for gas');
    expect(html).toContain('return to Zerion');
  });

  it.each([
    undefined,
    '0',
    '0.000',
    '-1',
    'NaN',
    '1e-3',
    '0x1',
    '0.0000000000000000001',
    '1.',
    '.01',
    '1.2.3',
    '1 ETH',
  ])(
    'keeps both bridges and hides the local swap for an absent, empty or invalid native balance %s',
    (nativeBalance) => {
      const html = render({ nativeBalance });
      expect(html).toContain('Bridge ETH from Arbitrum');
      expect(html).toContain('Bridge Solana USDC to Base ETH');
      expect(html).toContain('SOL for gas');
      expect(html).toContain('Base receiving address');
      expect(html).not.toContain(wallet.address);
      expect(html.match(/href="[^"]+"/g)).toEqual([
        'href="https://www.bitpont.com/bridge/arbitrum/eth/base/eth/#bridgeTicket"',
        'href="https://www.bitpont.com/bridge/solana/usdc/base/eth/#bridgeTicket"',
      ]);
      expect(html).not.toContain('Swap USDC');
      expect(html).not.toContain('/swap/');
    },
  );

  it.each(['1', '0.000000000000000001'])(
    'keeps the swap available for a positive balance of %s ETH',
    (nativeBalance) => {
      expect(render({ nativeBalance })).toContain('Swap USDC for ETH on Base');
    },
  );

  it('excludes watch-only and non-EVM wallets, missing hints and unrelated targets', () => {
    expect(render({ wallet: watch })).toBe('');
    expect(render({ wallet: { ...wallet, address: '0x' + '0'.repeat(40) } })).toBe('');
    expect(render({ wallet: { ...wallet, address: 'other' } })).toBe('');
    expect(render({ depositTarget: resolve(2, 'usdc', 0) })).toBe('');
    expect(render({ depositTarget: resolve(1, 'usdc') })).toBe('');
    expect(render({ depositTarget: { outputChain: 'ethereum', outputFungibleId: 'eth' } })).toBe(
      '',
    );
  });

  it('requires an enabled Base mainnet with its native ETH implementation', () => {
    const asset = base.baseAsset!;
    for (const network of [
      null,
      { ...base, id: 'ethereum' },
      { ...base, testnet: true },
      { ...base, hidden: true },
      { ...base, flags: { ...base.flags, supportsSending: false } },
      { ...base, specification: { eip155: { chainId: 84532 } } },
      { ...base, baseAsset: null },
      { ...base, baseAsset: { ...asset, id: 'weth' } },
      { ...base, baseAsset: { ...asset, implementations: {} } },
      {
        ...base,
        baseAsset: {
          ...asset,
          implementations: {
            base: { address: '0x4200000000000000000000000000000000000006', decimals: 18 },
          },
        },
      },
    ]) {
      expect(render({ network })).toBe('');
    }
  });
});

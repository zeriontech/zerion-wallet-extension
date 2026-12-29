import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { networksFallbackInfo } from 'src/modules/networks/networks-fallback';
import { BaseEthTopUp } from './BaseEthTopUp';
import { resolveSendTopUpTarget } from './resolveSendTopUpTarget';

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

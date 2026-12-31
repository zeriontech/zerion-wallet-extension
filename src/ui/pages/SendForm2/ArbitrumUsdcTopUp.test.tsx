import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { networksFallbackInfo } from 'src/modules/networks/networks-fallback';
import { ArbitrumUsdcTopUp } from './ArbitrumUsdcTopUp';
import { exceedsBalance } from './exceedsBalance';

const network = networksFallbackInfo.find((n) => n.id === 'arbitrum')!;
const source = networksFallbackInfo.find((n) => n.id === 'binance-smart-chain')!;
const sender = '0x' + 'a'.repeat(40);
const watch = { name: null, address: sender };
const wallet = { ...watch, derivationPath: "m/44'/60'/0'/0/0" };
const formState = {
  inputChain: network.id,
  inputFungibleId: 'native-usdc',
  inputAmount: '1500.000001',
  to: '0x' + '3'.repeat(40),
};
function token(chain: string, id: string, address: string, decimals: number, quantity: string) {
  return {
    chain: { id: chain },
    fungible: { id, verified: true, implementations: { [chain]: { address, decimals } } },
    amount: { quantity },
  };
}
const usdc = token(
  network.id,
  formState.inputFungibleId,
  '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
  6,
  '1000',
);
const usdt = token(source.id, 'peg-usdt', '0x55d398326f99059fF775485246999027B3197955', 18, '700');
const bnb = {
  chain: { id: source.id },
  fungible: { ...source.baseAsset!, verified: true },
  amount: { quantity: '0.01' },
};

type Props = React.ComponentProps<typeof ArbitrumUsdcTopUp>;
function render(props: Partial<Props> = {}) {
  return renderToStaticMarkup(
    <ArbitrumUsdcTopUp
      wallet={wallet}
      sender={sender}
      network={network}
      source={source}
      formState={formState}
      positions={[usdc, usdt, bnb]}
      {...props}
    />,
  );
}

describe('Arbitrum USDC send shortfall', () => {
  it('shows a fixed bridge only while the send form detects a shortfall', () => {
    function send(quantity: string) {
      const position = { ...usdc, amount: { quantity } };
      const short = exceedsBalance({ formState, inputPrice: 1, balanceQuantity: quantity });
      const html = render({ positions: [position, usdt, bnb] });
      expect(html.includes('#bridgeTicket')).toBe(short);
      return html;
    }
    const before = send('1500');
    expect(before).toContain('0.000001 more USDC');
    expect(before).toContain('Get a fresh quote');
    expect(before).toContain('USDT balance may not cover the shortfall');
    expect(send('1500.000001')).toBe('');
    expect(send('1501')).toBe('');
  });
  it('only offers the specific market with a private, opt-in handoff', () => {
    const html = render();
    expect(html).toContain('500.000001 more USDC');
    expect(html).not.toContain('<details open');
    expect(html.match(/href="[^"]+"/g)).toEqual([
      'href="https://www.bitpont.com/bridge/evm-56/usdt/arbitrum/usdc/#bridgeTicket"',
    ]);
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('referrerPolicy="no-referrer"');
    for (const text of [
      '0.40%',
      'minimum received',
      'BNB for gas',
      'ETH for gas',
      'your own address',
    ])
      expect(html).toContain(text);
    expect(html).not.toContain(sender);
    expect(html).not.toContain(formState.to);
    expect(html).not.toContain(formState.inputAmount);
  });
  it('preserves the smallest USDC unit even above Number.MAX_SAFE_INTEGER base units', () => {
    expect(
      render({
        positions: [{ ...usdc, amount: { quantity: '9007199254.740992' } }, usdt, bnb],
        formState: { ...formState, inputAmount: '9007199254.740993' },
      }),
    ).toContain('0.000001 more USDC');
  });
  it.each(['1000', '999.999999', '0', '0xFAE', '1e9', '1500.0000001', '-100', 'NaN', ''])(
    'requires a valid positive shortfall for %s',
    (inputAmount) => {
      expect(render({ formState: { ...formState, inputAmount } })).toBe('');
    },
  );
  it('rejects unknown, hidden, test and mismatched networks', () => {
    for (const [field, chain] of [
      ['source', source],
      ['network', network],
    ] as const) {
      for (const value of [
        null,
        { ...chain, hidden: true },
        { ...chain, testnet: true },
        { ...chain, id: 'base' },
        { ...chain, flags: { ...chain.flags, supportsSending: false } },
        { ...chain, specification: { eip155: { chainId: 1 } } },
        { ...chain, baseAsset: null },
      ]) {
        expect(render({ [field]: value })).toBe('');
      }
    }
  });
  it('excludes watch-only, self, mismatched and non-token sends', () => {
    expect(render({ wallet: watch })).toBe('');
    expect(render({ sender: formState.to })).toBe('');
    for (const change of [
      { inputChain: 'base' },
      { inputKind: 'currency' as const },
      { inputFungibleId: 'usdc.e' },
      { to: sender },
      { to: '0x' + '0'.repeat(40) },
      { to: '0xabc' },
      { to: undefined },
      { nftId: 'test' },
      { data: '0x01' },
    ]) {
      expect(render({ formState: { ...formState, ...change } })).toBe('');
    }
  });
  it('requires all three verified, revealed holdings including BNB gas', () => {
    const holdings = [usdc, usdt, bnb];
    holdings.forEach((p, index) => {
      const others = holdings.filter((other) => other !== p);
      expect(render({ positions: others })).toBe('');
      for (const invalid of [
        { ...p, chain: { id: 'base' } },
        { ...p, fungible: { ...p.fungible, verified: false } },
        { ...p, amount: { ...p.amount, encrypted: true } },
        { ...p, fungible: { ...p.fungible, implementations: {} } },
      ]) {
        expect(render({ positions: [...others, invalid] })).toBe('');
      }
      for (const quantity of [
        'NaN',
        '1e3',
        '1.0000000000000000001',
        '-1',
        '0x1',
        ...(index === 0 ? ['1.0000001'] : ['0', '0.00']),
      ]) {
        expect(render({ positions: [...others, { ...p, amount: { quantity } }] })).toBe('');
      }
    });
  });
  it('does not confuse USDC.e, a different source contract, wrapped gas or the wrong decimals', () => {
    const bridged = token(
      network.id,
      formState.inputFungibleId,
      '0xff970a61a04b1ca14834a43f5de4533ebddb5cc8',
      6,
      '1',
    );
    expect(render({ positions: [bridged, usdt, bnb] })).toBe('');
    expect(render({ positions: [usdc, token(source.id, 'peg-usdt', sender, 18, '1'), bnb] })).toBe(
      '',
    );
    expect(
      render({
        positions: [
          usdc,
          token(source.id, 'peg-usdt', usdt.fungible.implementations[source.id].address, 6, '1'),
          bnb,
        ],
      }),
    ).toBe('');
    expect(
      render({ positions: [usdc, usdt, token(source.id, bnb.fungible.id, sender, 18, '1')] }),
    ).toBe('');
  });
});

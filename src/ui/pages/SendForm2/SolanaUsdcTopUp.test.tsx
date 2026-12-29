import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { networksFallbackInfo } from 'src/modules/networks/networks-fallback';
import { SolanaUsdcTopUp } from './SolanaUsdcTopUp';
import { exceedsBalance } from './exceedsBalance';

const network = networksFallbackInfo.find((candidate) => candidate.id === 'solana')!;
const sender = '9xQeWvG816bUx9EPfEZzHFKMf9wZcyjnK3BvGoK2u1Y1';
const wallet = { name: null, address: sender, derivationPath: "m/44'/501'/0'/0'" };
const mint = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const formState = {
  inputChain: 'solana',
  inputFungibleId: 'native-usdc',
  inputAmount: '41.300001',
  to: 'GYS1ZWFm2HMN38rzMoLF5jrLhjq7t3kdabqNvwMzKzBh',
};
const usdc = {
  chain: { id: 'solana' },
  fungible: {
    id: formState.inputFungibleId,
    verified: true,
    implementations: { solana: { address: mint, decimals: 6 } },
  },
  amount: { quantity: '39.3' },
};
const sol = {
  chain: usdc.chain,
  fungible: { ...network.baseAsset!, verified: true },
  amount: { quantity: '0.5' },
};

type Props = React.ComponentProps<typeof SolanaUsdcTopUp>;
function render(props: Partial<Props> = {}) {
  return renderToStaticMarkup(
    <SolanaUsdcTopUp
      wallet={wallet}
      sender={sender}
      network={network}
      formState={formState}
      positions={[usdc, sol]}
      {...props}
    />,
  );
}

describe('Solana USDC send shortfall', () => {
  it('calculates the gap locally and opens only fixed, private markets', () => {
    expect(
      exceedsBalance({ formState, inputPrice: 1, balanceQuantity: usdc.amount.quantity }),
    ).toBe(true);
    const html = render();
    expect(html).toContain('<details');
    expect(html).not.toContain('open=""');
    expect(html.split('</summary>')[0]).not.toContain('2.000001');
    expect(html).toContain('2.000001 more USDC');
    expect(html).not.toContain(sender);
    expect(html).not.toContain(formState.to);
    expect(html).not.toContain(formState.inputAmount);
    expect(html).toContain('may charge a fee');
    expect(html).toContain('your own Solana address');
    expect(html).toContain('BNB for gas');
    expect(html.match(/href="[^"]+"/g)).toEqual([
      'href="https://www.bitpont.com/swap/sol/usdc/#swap-workspace"',
      'href="https://www.bitpont.com/bridge/evm-56/usdc/solana/usdc/#bridgeTicket"',
      'href="https://www.bitpont.com/bridge/evm-56/usdt/solana/usdc/#bridgeTicket"',
    ]);
    expect(html.match(/rel="noopener noreferrer"/g)).toHaveLength(3);
    expect(html.match(/referrerpolicy="no-referrer"/gi)).toHaveLength(3);
    expect(html.match(/target="_blank"/g)).toHaveLength(3);
  });

  it('updates the displayed gap at the last USDC decimal without rounding it away', () => {
    expect(render({ formState: { ...formState, inputAmount: '39.300001' } })).toContain(
      '0.000001 more USDC',
    );
    expect(
      render({ positions: [usdc, { ...sol, fungible: { ...sol.fungible, verified: false } }] }),
    ).not.toContain('Swap SOL');
  });

  it.each(['0', '0.0', 'NaN', '1e6', '0.0000000001', '-1', '0x1'])(
    'hides the swap for SOL quantity %s',
    (quantity) => {
      const html = render({ positions: [usdc, { ...sol, amount: { quantity } }] });
      expect(html).not.toContain('Swap SOL');
      expect(html.match(/href=/g)).toHaveLength(2);
    },
  );

  it('excludes missing, concealed or non-native SOL', () => {
    for (const positions of [
      [usdc],
      [usdc, { ...sol, amount: { ...sol.amount, encrypted: true } }],
      [
        usdc,
        {
          ...sol,
          fungible: {
            ...sol.fungible,
            implementations: { solana: { address: mint, decimals: 9 } },
          },
        },
      ],
    ]) {
      expect(render({ positions })).not.toContain('Swap SOL');
    }
  });

  it('requires a current signing account on enabled Solana mainnet', () => {
    expect(render({ sender: sender.toLowerCase() })).toBe('');
    expect(render({ wallet: { name: null, address: sender } })).toBe('');
    expect(render({ sender: 'invalid', wallet: { ...wallet, address: 'invalid' } })).toBe('');
    for (const candidate of [
      null,
      { ...network, id: 'base' },
      { ...network, testnet: true },
      { ...network, hidden: true },
      { ...network, flags: { ...network.flags, supportsSending: false } },
      { ...network, baseAsset: null },
      { ...network, specification: { solana: { genesisHash: 'devnet' } } },
    ])
      expect(render({ network: candidate })).toBe('');
  });

  it('excludes fabricated balances, concealed tokens, copies and unverified mints', () => {
    expect(render({ positions: [] })).toBe('');
    for (const position of [
      { ...usdc, chain: { id: 'base' } },
      { ...usdc, amount: { quantity: '0', encrypted: true } },
      { ...usdc, amount: { quantity: 'NaN' } },
      { ...usdc, amount: { quantity: '39.1111111' } },
      { ...usdc, fungible: { ...usdc.fungible, verified: false } },
      { ...usdc, fungible: { ...usdc.fungible, implementations: {} } },
      {
        ...usdc,
        fungible: {
          ...usdc.fungible,
          implementations: { solana: { address: mint.toLowerCase(), decimals: 6 } },
        },
      },
      {
        ...usdc,
        fungible: { ...usdc.fungible, implementations: { solana: { address: mint, decimals: 9 } } },
      },
    ])
      expect(render({ positions: [position] })).toBe('');
  });

  it('hides for a covered amount or unrelated send', () => {
    for (const patch of [
      { inputAmount: '39.3' },
      { inputAmount: '39.299999' },
      { inputAmount: '40.0000001' },
      { inputAmount: '1e2' },
      { inputAmount: 'Infinity' },
      { to: undefined },
      { to: sender },
      { to: 'wrong' },
      { to: '11111111111111111111111111111111' },
      { nftId: 'nft' },
      { data: '0x1234' },
      { inputFungibleId: 'other' },
      { inputChain: 'ethereum' },
      { inputKind: 'currency' as const },
    ])
      expect(render({ formState: { ...formState, ...patch } })).toBe('');
  });
});

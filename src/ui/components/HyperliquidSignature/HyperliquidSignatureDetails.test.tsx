import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test } from 'vite-plus/test';
import type { TypedData } from 'src/modules/ethereum/message-signing/TypedData';
import { getHyperliquidSignatureSummary } from 'src/modules/hyperliquid/security/hyperliquidTypedData';
import { HyperliquidSignatureDetails } from './HyperliquidSignatureDetails';

const USD_SEND = 'HyperliquidTransaction:UsdSend';
const SET_REFERRER = 'HyperliquidTransaction:SetReferrer';

const strings = (...names: string[]) => names.map((name) => ({ name, type: 'string' }));

function render(params: Pick<TypedData, 'types' | 'primaryType' | 'message'>) {
  const summary = getHyperliquidSignatureSummary({
    domain: { name: 'HyperliquidSignTransaction', version: '1', chainId: 42161 },
    ...params,
  });
  if (!summary) {
    throw new Error('Expected a Hyperliquid summary');
  }
  return renderToStaticMarkup(<HyperliquidSignatureDetails summary={summary} />);
}

describe('HyperliquidSignatureDetails', () => {
  test('describes the signed transfer, whatever the payload calls itself', () => {
    const html = render({
      types: {
        [USD_SEND]: strings('hyperliquidChain', 'destination', 'amount'),
        Wrapper: [{ name: 'value', type: USD_SEND }],
      },
      primaryType: SET_REFERRER,
      message: { hyperliquidChain: 'Mainnet', destination: '0xabc', amount: '100', code: 'ZERION' },
    });
    expect(html).toContain('Send USDC');
    expect(html).toContain('100 USDC');
    expect(html).not.toContain('referral');
    expect(html).not.toContain('ZERION');
  });

  test('describes a referral code signature', () => {
    const html = render({
      types: { [SET_REFERRER]: strings('hyperliquidChain', 'code') },
      primaryType: SET_REFERRER,
      message: { hyperliquidChain: 'Mainnet', code: 'ZERION' },
    });
    expect(html).toContain('Set referral code');
    expect(html).toContain('ZERION');
  });

  test('points to the raw payload when the signed type is unclear', () => {
    const html = render({ types: {}, primaryType: USD_SEND, message: { amount: '100' } });
    expect(html).toContain('Unrecognized Hyperliquid action');
    expect(html).toContain('Check the raw payload before signing');
    expect(html).not.toContain('Send USDC');
  });
});

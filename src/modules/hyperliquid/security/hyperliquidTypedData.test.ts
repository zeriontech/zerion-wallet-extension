import type { TypedData } from 'src/modules/ethereum/message-signing/TypedData';
import {
  getExtraFeeProtectionDecision,
  getHyperliquidSignatureSummary,
  isOfficialHyperliquidOrigin,
  isZeroHyperliquidFeeRate,
  parseHyperliquidFeePercent,
} from './hyperliquidTypedData';

const ACTION_FIELDS: Record<string, string> = {
  ApproveAgent: 'string hyperliquidChain,address agentAddress,string agentName,uint64 nonce',
  ApproveBuilderFee: 'string hyperliquidChain,string maxFeeRate,address builder,uint64 nonce',
  Withdraw: 'string hyperliquidChain,string destination,string amount,uint64 time',
  UsdSend: 'string hyperliquidChain,string destination,string amount,uint64 time',
  SpotSend: 'string hyperliquidChain,string destination,string token,string amount,uint64 time',
  SetReferrer: 'string hyperliquidChain,string code,uint64 nonce',
  UserSetAbstraction: 'string hyperliquidChain,address user,string abstraction,uint64 nonce',
};

function parseFields(fields = 'string hyperliquidChain') {
  return fields.split(',').map((field) => {
    const [type, name] = field.split(' ');
    return { name, type };
  });
}

function hyperliquidTypedData(
  primaryType: string,
  message: Record<string, unknown> = {},
): TypedData {
  return {
    domain: {
      name: 'HyperliquidSignTransaction',
      version: '1',
      chainId: 42161,
      verifyingContract: '0x0000000000000000000000000000000000000000',
    },
    types: {
      EIP712Domain: [],
      [`HyperliquidTransaction:${primaryType}`]: parseFields(ACTION_FIELDS[primaryType]),
    },
    primaryType: `HyperliquidTransaction:${primaryType}`,
    message,
  };
}

describe('isOfficialHyperliquidOrigin', () => {
  test('accepts the exact official origin', () => {
    expect(isOfficialHyperliquidOrigin('https://app.hyperliquid.xyz')).toBe(true);
    expect(isOfficialHyperliquidOrigin('https://app.hyperliquid.xyz/')).toBe(true);
    expect(isOfficialHyperliquidOrigin('https://app.hyperliquid.xyz/trade')).toBe(true);
  });

  test('rejects lookalikes, subdomains and other schemes', () => {
    expect(isOfficialHyperliquidOrigin('https://app.hyperliquid.xyz.evil.test')).toBe(false);
    expect(isOfficialHyperliquidOrigin('https://app.hyperliquid.xyz@evil.test')).toBe(false);
    expect(isOfficialHyperliquidOrigin('https://trade.app.hyperliquid.xyz')).toBe(false);
    expect(isOfficialHyperliquidOrigin('http://app.hyperliquid.xyz')).toBe(false);
    expect(isOfficialHyperliquidOrigin('https://hyperliquid.xyz')).toBe(false);
    expect(isOfficialHyperliquidOrigin(null)).toBe(false);
  });
});

describe('parseHyperliquidFeePercent', () => {
  test('parses the documented percentage format', () => {
    expect(parseHyperliquidFeePercent('0.1%')).toBe(0.1);
    expect(parseHyperliquidFeePercent('0.04%')).toBe(0.04);
    expect(parseHyperliquidFeePercent('0%')).toBe(0);
    expect(parseHyperliquidFeePercent(' 0.0 % ')).toBe(0);
    expect(parseHyperliquidFeePercent(0.1)).toBe(0.1);
  });

  test('missing and malformed values are unknown, not zero', () => {
    expect(parseHyperliquidFeePercent(undefined)).toBeNull();
    expect(parseHyperliquidFeePercent(null)).toBeNull();
    expect(parseHyperliquidFeePercent('')).toBeNull();
    expect(parseHyperliquidFeePercent('0.1')).toBeNull();
    expect(parseHyperliquidFeePercent('-1%')).toBeNull();
    expect(parseHyperliquidFeePercent('ten percent')).toBeNull();
    expect(parseHyperliquidFeePercent(Number.NaN)).toBeNull();
    expect(parseHyperliquidFeePercent(Number.POSITIVE_INFINITY)).toBeNull();
  });
});

describe('isZeroHyperliquidFeeRate', () => {
  test('only a parseable zero is zero', () => {
    expect(isZeroHyperliquidFeeRate('0%')).toBe(true);
    expect(isZeroHyperliquidFeeRate('0.00%')).toBe(true);
    expect(isZeroHyperliquidFeeRate(0)).toBe(true);
    expect(isZeroHyperliquidFeeRate(undefined)).toBe(false);
    expect(isZeroHyperliquidFeeRate('')).toBe(false);
    expect(isZeroHyperliquidFeeRate('0.1%')).toBe(false);
    expect(isZeroHyperliquidFeeRate('garbage')).toBe(false);
  });
});

describe('getHyperliquidSignatureSummary', () => {
  test('returns null for non-Hyperliquid domains', () => {
    expect(
      getHyperliquidSignatureSummary({
        domain: { name: 'Permit2' },
        types: {},
        primaryType: 'PermitSingle',
        message: {},
      }),
    ).toBeNull();
  });

  test('decodes ApproveBuilderFee including a malformed fee', () => {
    const summary = getHyperliquidSignatureSummary(
      hyperliquidTypedData('ApproveBuilderFee', {
        hyperliquidChain: 'Mainnet',
        maxFeeRate: '0.1%',
        builder: '0x7a1e00000000000000000000000000000000c3f0',
        nonce: 1,
      }),
    );
    expect(summary).toMatchObject({
      kind: 'approveBuilderFee',
      primaryType: 'ApproveBuilderFee',
      builder: '0x7a1e00000000000000000000000000000000c3f0',
      maxFeeRate: '0.1%',
      feePercent: 0.1,
      isL1Action: false,
    });

    const malformed = getHyperliquidSignatureSummary(
      hyperliquidTypedData('ApproveBuilderFee', { maxFeeRate: 'not-a-fee', builder: '0xabc' }),
    );
    expect(malformed?.kind).toBe('approveBuilderFee');
    expect(malformed?.feePercent).toBeNull();
  });

  test('decodes ApproveAgent and its expiration suffix', () => {
    const summary = getHyperliquidSignatureSummary(
      hyperliquidTypedData('ApproveAgent', {
        agentAddress: '0x1111111111111111111111111111111111111111',
        agentName: 'web valid_until 1767225600000',
      }),
    );
    expect(summary).toMatchObject({
      kind: 'approveAgent',
      agentAddress: '0x1111111111111111111111111111111111111111',
      agentName: 'web valid_until 1767225600000',
      agentValidUntil: 1767225600000,
    });
  });

  test('decodes transfer, withdraw and referrer payloads', () => {
    expect(
      getHyperliquidSignatureSummary(
        hyperliquidTypedData('Withdraw', { destination: '0xabc', amount: '12.5' }),
      ),
    ).toMatchObject({ kind: 'withdraw', destination: '0xabc', amount: '12.5' });
    expect(
      getHyperliquidSignatureSummary(
        hyperliquidTypedData('UsdSend', { destination: '0xabc', amount: '1' }),
      ),
    ).toMatchObject({ kind: 'usdSend', destination: '0xabc', amount: '1' });
    expect(
      getHyperliquidSignatureSummary(
        hyperliquidTypedData('SpotSend', {
          destination: '0xabc',
          token: 'USDC:0xdef',
          amount: '3',
        }),
      ),
    ).toMatchObject({ kind: 'spotSend', token: 'USDC:0xdef', amount: '3' });
    expect(
      getHyperliquidSignatureSummary(hyperliquidTypedData('SetReferrer', { code: 'ZERION' })),
    ).toMatchObject({ kind: 'setReferrer', code: 'ZERION' });
  });

  test('flags Exchange-domain L1 actions instead of inventing fields', () => {
    const summary = getHyperliquidSignatureSummary({
      domain: { name: 'Exchange', version: '1', chainId: 1337 },
      types: {},
      primaryType: 'Agent',
      message: { source: 'a', connectionId: '0x' + '00'.repeat(32) },
    });
    expect(summary).toMatchObject({ kind: 'l1Action', isL1Action: true });
  });

  test('unknown primary types stay unknown', () => {
    expect(getHyperliquidSignatureSummary(hyperliquidTypedData('SomeNewAction', {}))).toMatchObject(
      { kind: 'unknown', primaryType: 'SomeNewAction' },
    );
  });
});

describe('the summary describes what is signed', () => {
  const REFERRER = 'HyperliquidTransaction:SetReferrer';
  /** A payload that claims one type in `primaryType` and signs another */
  const withClaimedType = (typedData: TypedData, primaryType: string): TypedData => ({
    ...typedData,
    types: {
      ...typedData.types,
      Wrapper: [{ name: 'value', type: String(typedData.primaryType) }],
    },
    primaryType,
  });
  const usdSend = hyperliquidTypedData('UsdSend', {
    hyperliquidChain: 'Mainnet',
    destination: '0xabc',
    amount: '100',
    time: 1,
  });

  test('a declared primary type that is not signed is ignored', () => {
    const summary = getHyperliquidSignatureSummary({
      ...withClaimedType(usdSend, REFERRER),
      message: { ...usdSend.message, code: 'ZERION' },
    });
    expect(summary).toMatchObject({
      kind: 'usdSend',
      rawPrimaryType: 'HyperliquidTransaction:UsdSend',
      destination: '0xabc',
      amount: '100',
    });
    expect(summary?.code).toBeUndefined();
  });

  test.each([undefined, REFERRER])(
    'a payload whose type cannot be resolved is not described (%s)',
    (primaryType) => {
      const summary = getHyperliquidSignatureSummary({ ...usdSend, primaryType });
      expect(summary?.kind).toBe('unknown');
      expect(summary?.rawPrimaryType).toBe('');
    },
  );

  test('message values outside the signed type are not shown', () => {
    const summary = getHyperliquidSignatureSummary({
      ...usdSend,
      types: { 'HyperliquidTransaction:UsdSend': parseFields('string destination,uint64 amount') },
    });
    expect(summary?.destination).toBe('0xabc');
    expect(summary?.amount).toBeUndefined();

    const agent = hyperliquidTypedData('ApproveAgent', {
      agent: '0x1111111111111111111111111111111111111111',
    });
    expect(getHyperliquidSignatureSummary(agent)?.agentAddress).toBeUndefined();
  });

  test('fee protection follows the signed type', () => {
    const decision = getExtraFeeProtectionDecision({
      origin: 'https://app.hyperliquid.xyz',
      typedData: withClaimedType(
        hyperliquidTypedData('ApproveBuilderFee', { maxFeeRate: '0.1%' }),
        REFERRER,
      ),
      protectionEnabled: true,
    });
    expect(decision.blocked).toBe(true);
  });
});

describe('getExtraFeeProtectionDecision', () => {
  const official = 'https://app.hyperliquid.xyz';

  test('blocks non-zero builder fees from the official origin', () => {
    const decision = getExtraFeeProtectionDecision({
      origin: official,
      typedData: hyperliquidTypedData('ApproveBuilderFee', { maxFeeRate: '0.1%' }),
      protectionEnabled: true,
    });
    expect(decision.isSuspiciousBuilderFee).toBe(true);
    expect(decision.blocked).toBe(true);
  });

  test('blocks missing and malformed fees', () => {
    for (const maxFeeRate of [undefined, '', 'oops', '-0.1%', null]) {
      const decision = getExtraFeeProtectionDecision({
        origin: official,
        typedData: hyperliquidTypedData('ApproveBuilderFee', { maxFeeRate }),
        protectionEnabled: true,
      });
      expect(decision.blocked).toBe(true);
    }
  });

  test('allows an explicit zero fee', () => {
    const decision = getExtraFeeProtectionDecision({
      origin: official,
      typedData: hyperliquidTypedData('ApproveBuilderFee', { maxFeeRate: '0%' }),
      protectionEnabled: true,
    });
    expect(decision.isSuspiciousBuilderFee).toBe(false);
    expect(decision.blocked).toBe(false);
  });

  test('the setting turns blocking off, but the approval stays suspicious', () => {
    const decision = getExtraFeeProtectionDecision({
      origin: official,
      typedData: hyperliquidTypedData('ApproveBuilderFee', { maxFeeRate: '0.1%' }),
      protectionEnabled: false,
    });
    expect(decision.isSuspiciousBuilderFee).toBe(true);
    expect(decision.blocked).toBe(false);
  });

  test('does not block other origins, other actions or other domains', () => {
    expect(
      getExtraFeeProtectionDecision({
        origin: 'https://app.hyperliquid.xyz.evil.test',
        typedData: hyperliquidTypedData('ApproveBuilderFee', { maxFeeRate: '0.1%' }),
        protectionEnabled: true,
      }).blocked,
    ).toBe(false);
    expect(
      getExtraFeeProtectionDecision({
        origin: official,
        typedData: hyperliquidTypedData('ApproveAgent', {}),
        protectionEnabled: true,
      }).blocked,
    ).toBe(false);
    expect(
      getExtraFeeProtectionDecision({
        origin: official,
        typedData: {
          domain: { name: 'Permit2' },
          types: {},
          primaryType: 'PermitSingle',
          message: {},
        },
        protectionEnabled: true,
      }).blocked,
    ).toBe(false);
  });
});

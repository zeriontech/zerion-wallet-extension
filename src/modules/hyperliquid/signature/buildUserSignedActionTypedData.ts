import type { TypedData } from '../../ethereum/message-signing/TypedData';
import { HYPERLIQUID_SIGNATURE_CHAIN_ID, HYPERLIQUID_USER_SIGNED_DOMAIN } from '../constants';
import type { UserSignedAction } from '../actions/types';
const domainTypes = [
  { name: 'name', type: 'string' },
  { name: 'version', type: 'string' },
  { name: 'chainId', type: 'uint256' },
  { name: 'verifyingContract', type: 'address' },
];
export function buildUserSignedActionTypedData(action: UserSignedAction): TypedData {
  const info =
    action.type === 'approveBuilderFee'
      ? [
          'ApproveBuilderFee',
          [
            ['hyperliquidChain', 'string'],
            ['maxFeeRate', 'string'],
            ['builder', 'address'],
            ['nonce', 'uint64'],
          ],
        ]
      : action.type === 'userSetAbstraction'
        ? [
            'UserSetAbstraction',
            [
              ['hyperliquidChain', 'string'],
              ['user', 'address'],
              ['abstraction', 'string'],
              ['nonce', 'uint64'],
            ],
          ]
        : [
            'Withdraw',
            [
              ['hyperliquidChain', 'string'],
              ['destination', 'string'],
              ['amount', 'string'],
              ['time', 'uint64'],
            ],
          ];
  const primaryType = `HyperliquidTransaction:${info[0]}`,
    fields = info[1] as string[][];
  return {
    types: {
      EIP712Domain: domainTypes,
      [primaryType]: fields.map(([name, type]) => ({ name, type })),
    },
    primaryType,
    domain: { ...HYPERLIQUID_USER_SIGNED_DOMAIN, chainId: HYPERLIQUID_SIGNATURE_CHAIN_ID },
    message: Object.fromEntries(
      fields.map(([name]) => [name, (action as unknown as Record<string, unknown>)[name]]),
    ),
  };
}

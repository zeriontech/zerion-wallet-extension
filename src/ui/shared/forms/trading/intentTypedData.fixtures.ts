import type { TypedDataDocument } from 'src/shared/types/Quote';

const fields = (...items: string[]) =>
  items.map((item) => {
    const [name, type] = item.split(':');
    return { name, type };
  });
const permit2Domain = (chainId: number) => ({
  name: 'Permit2',
  chainId,
  verifyingContract: '0x000000000022d473030f116ddee9f6b43ac78ba3',
});

export const ZEROX_GASLESS_PERMIT: TypedDataDocument = {
  types: {
    EIP712Domain: fields(
      'name:string',
      'version:string',
      'chainId:uint256',
      'verifyingContract:address',
    ),
    Permit: fields(
      'owner:address',
      'spender:address',
      'value:uint256',
      'nonce:uint256',
      'deadline:uint256',
    ),
  },
  domain: {
    name: 'USD Coin',
    version: '2',
    chainId: 8453,
    verifyingContract: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913',
  },
  message: {
    owner: '0xa9d1e08c7793af67e9d92fe308d5697fb81d3e43',
    spender: '0x000000000022d473030f116ddee9f6b43ac78ba3',
    value: '115792089237316195423570985008687907853269984665640564039457584007913129639935',
    nonce: 0,
    deadline: '1783515667',
  },
  primaryType: 'Permit',
};

export const ZEROX_GASLESS_TRADE: TypedDataDocument = {
  types: {
    TokenPermissions: fields('token:address', 'amount:uint256'),
    SlippageAndActions: fields(
      'recipient:address',
      'buyToken:address',
      'minAmountOut:uint256',
      'actions:bytes[]',
    ),
    PermitWitnessTransferFrom: fields(
      'permitted:TokenPermissions',
      'spender:address',
      'nonce:uint256',
      'deadline:uint256',
      'slippageAndActions:SlippageAndActions',
    ),
    EIP712Domain: fields('name:string', 'chainId:uint256', 'verifyingContract:address'),
  },
  domain: permit2Domain(8453),
  message: {
    permitted: { token: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913', amount: '100000000' },
    spender: '0x68a14203953130ae840e37dbe3d64c1e6858da7b',
    nonce: '2241959297937691820908574931991606',
    deadline: '1783429566',
    slippageAndActions: {
      recipient: '0xa9d1e08c7793af67e9d92fe308d5697fb81d3e43',
      buyToken: '0x4200000000000000000000000000000000000006',
      minAmountOut: '55173585948043068',
      actions: ['0x0dfeb41900000000000000000000000068a14203953130ae840e37dbe3d64c1e6858da7b'],
    },
  },
  primaryType: 'PermitWitnessTransferFrom',
};

export const RELAY_RECEIVE_WITH_AUTHORIZATION: TypedDataDocument = {
  domain: {
    name: 'USD Coin',
    version: '2',
    chainId: 8453,
    verifyingContract: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
  },
  types: {
    ReceiveWithAuthorization: fields(
      'from:address',
      'to:address',
      'value:uint256',
      'validAfter:uint256',
      'validBefore:uint256',
      'nonce:bytes32',
    ),
  },
  primaryType: 'ReceiveWithAuthorization',
  message: {
    from: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045',
    to: '0xccc88a9d1b4ed6b0eaba998850414b24f1c315be',
    value: '5000000',
    validAfter: 0,
    validBefore: 1785326249,
    nonce: '0x1b00a9efc409973ebac9c373e84c66ad1e1c35ae523d3d77e750331e8785afd7',
  },
};

export const RELAY_PERMIT2_BATCH: TypedDataDocument = {
  domain: {
    ...permit2Domain(8453),
    verifyingContract: '0x000000000022D473030F116dDEE9F6B43aC78BA3',
  },
  types: {
    PermitBatchWitnessTransferFrom: fields(
      'permitted:TokenPermissions[]',
      'spender:address',
      'nonce:uint256',
      'deadline:uint256',
      'witness:RelayerWitness',
    ),
    TokenPermissions: fields('token:address', 'amount:uint256'),
    RelayerWitness: fields(
      'relayer:address',
      'refundTo:address',
      'nftRecipient:address',
      'metadata:bytes',
      'call3Values:Call3Value[]',
    ),
    Call3Value: fields('target:address', 'allowFailure:bool', 'value:uint256', 'callData:bytes'),
  },
  primaryType: 'PermitBatchWitnessTransferFrom',
  message: {
    permitted: [
      { token: '0x4200000000000000000000000000000000000006', amount: '2000000000000000' },
    ],
    nonce: '90497376344974',
    deadline: 1785846867,
    spender: '0xccc88a9d1b4ed6b0eaba998850414b24f1c315be',
    witness: {
      relayer: '0xf70da97812cb96acdf810712aa562db8dfa3dbef',
      refundTo: '0xf70da97812cb96acdf810712aa562db8dfa3dbef',
      nftRecipient: '0xf70da97812cb96acdf810712aa562db8dfa3dbef',
      metadata: '0xa0368de0988f4b6a161babaa78e9e879778a3bff51fff98072a759649b61a7d200',
      call3Values: [
        {
          target: '0xb92fe925dc43a0ecde6c8b1a2709c170ec4fff4f',
          allowFailure: false,
          value: 0,
          callData: '0x73b7bb2f',
        },
      ],
    },
  },
};

export const UNISWAPX_DUTCH_V2: TypedDataDocument = {
  domain: permit2Domain(1),
  types: {
    PermitWitnessTransferFrom: fields(
      'permitted:TokenPermissions',
      'spender:address',
      'nonce:uint256',
      'deadline:uint256',
      'witness:V2DutchOrder',
    ),
    TokenPermissions: fields('token:address', 'amount:uint256'),
    V2DutchOrder: fields(
      'info:OrderInfo',
      'cosigner:address',
      'baseInputToken:address',
      'baseInputStartAmount:uint256',
      'baseInputEndAmount:uint256',
      'baseOutputs:DutchOutput[]',
    ),
    OrderInfo: fields(
      'reactor:address',
      'swapper:address',
      'nonce:uint256',
      'deadline:uint256',
      'additionalValidationContract:address',
      'additionalValidationData:bytes',
    ),
    DutchOutput: fields(
      'token:address',
      'startAmount:uint256',
      'endAmount:uint256',
      'recipient:address',
    ),
  },
  primaryType: 'PermitWitnessTransferFrom',
  message: {
    permitted: { token: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', amount: '5000000000' },
    spender: '0x00000011F84B9aa48e5f8aA8B9897600006289Be',
    nonce: '1993352846920734032634734350928880511572699632845146716255647359580601202434',
    deadline: 1785331177,
    witness: {
      info: {
        reactor: '0x00000011F84B9aa48e5f8aA8B9897600006289Be',
        swapper: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045',
        nonce: '1993352846920734032634734350928880511572699632845146716255647359580601202434',
        deadline: 1785331177,
        additionalValidationContract: '0x0000000000000000000000000000000000000000',
        additionalValidationData: '0x',
      },
      cosigner: '0x4449Cd34d1eb1FEDCF02A1Be3834FfDe8E6A6180',
      baseInputToken: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
      baseInputStartAmount: '5000000000',
      baseInputEndAmount: '5000000000',
      baseOutputs: [
        {
          token: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
          startAmount: '2606838986169813837',
          endAmount: '2580770596308115699',
          recipient: '0x3333333333333333333333333333333333333333',
        },
        {
          token: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
          startAmount: '17583631538646685',
          endAmount: '17407795223260218',
          recipient: '0x8888888888888888888888888888888888888888',
        },
      ],
    },
  },
};

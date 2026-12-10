class RpcError extends Error {
  constructor(public code: number, message: string) { super(message); }
}
export class InvalidParams extends RpcError { constructor(message = 'Invalid params') { super(-32602, message); } }
export class MethodNotFound extends RpcError { constructor(message = 'Method not found') { super(-32601, message); } }
export class MethodNotImplemented extends RpcError { constructor(message = 'Method not supported') { super(-32004, message); } }
export class RecordNotFound extends RpcError { constructor(message = 'Record not found') { super(-32603, message); } }
export class UserRejected extends RpcError { constructor(message = 'Rejected by User') { super(4001, message); } }
export class UserRejectedTxSignature extends RpcError { constructor(message = 'Tx Signature: User denied transaction signature.') { super(4001, message); } }
export class OriginNotAllowed extends RpcError { constructor(message = 'Origin Not Allowed: Try calling eth_requestAccounts first.') { super(4100, message); } }
export class SwitchChainError extends RpcError { constructor(message = 'Unrecognized chainId: Try adding the chain using wallet_addEthereumChain first.') { super(4902, message); } }
export class SessionExpired extends RpcError { constructor(message = 'Session expired') { super(2312103, message); } }
export class HandshakeFailed extends Error {}

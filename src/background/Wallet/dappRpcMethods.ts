import type { Wallet } from './Wallet';

type Controller = Wallet['publicEthereumController'];
export const DAPP_RPC_METHODS = [
  'eth_accounts',
  'eth_requestAccounts',
  'eth_chainId',
  'net_version',
  'eth_sendTransaction',
  'eth_signTypedData_v4',
  'eth_signTypedData',
  'eth_sign',
  'personal_sign',
  'wallet_switchEthereumChain',
  'wallet_addEthereumChain',
  'wallet_requestPermissions',
  'wallet_getPermissions',
  'wallet_getWalletNameFlags',
  'wallet_registerEip6963Support',
  'wallet_getGlobalPreferences',
  'wallet_isKnownDapp',
  'sol_connect',
  'sol_disconnect',
  'sol_signTransaction',
  'sol_signAndSendTransaction',
  'sol_signAllTransactions',
  'sol_signMessage',
] as const satisfies readonly (keyof Controller)[];
export type DappRpcMethod = (typeof DAPP_RPC_METHODS)[number];
const allowed = new Set<unknown>(DAPP_RPC_METHODS);
export function isDappRpcMethod(method: unknown): method is DappRpcMethod {
  return typeof method === 'string' && allowed.has(method);
}

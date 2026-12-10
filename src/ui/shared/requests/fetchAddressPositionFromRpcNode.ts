import { Connection as SolanaConnection, PublicKey } from '@solana/web3.js';
import type { AddressPosition } from 'src/defi-sdk.types';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import { Networks } from 'src/modules/networks/Networks';
import { isMatchForEcosystem } from 'src/shared/wallet/shared';
import { eth_getBalance } from 'src/modules/ethereum/eth_getBalance';
import { createAddressPosition } from './shared/createAddressPosition';
export async function fetchAddressPositionFromRpcNode({ address, network }: { address: string; network: NetworkInfo }): Promise<AddressPosition | null> { const ecosystem = Networks.getEcosystem(network); if (!isMatchForEcosystem(address, ecosystem)) return null; const rpcUrl = Networks.getNetworkRpcUrlInternal(network); if (ecosystem === 'solana') return createAddressPosition({ balance: String(await new SolanaConnection(rpcUrl).getBalance(new PublicKey(address))), network }); if (ecosystem === 'evm') return createAddressPosition({ balance: await eth_getBalance(rpcUrl, address), network }); throw new Error(`Unsupported ecosystem: ${ecosystem}`); }

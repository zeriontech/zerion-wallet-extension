import type { ChainId } from './ChainId';
import { UnsupportedNetwork } from '../../networks/errors';
export function wrappedGetNetworkById(networks: { getNetworkById(id: ChainId): unknown }, chainId: ChainId) { try { return networks.getNetworkById(chainId); } catch (error) { if (!(error instanceof UnsupportedNetwork)) throw error; throw new Error(`No network configuration found for ${chainId}.\nYou can add a custom network in the "Settings -> Networks" section.`); } }

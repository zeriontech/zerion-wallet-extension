import { isDappRpcMethod } from '../../Wallet/dappRpcMethods';
import { PORT_NAMES } from '../../../shared/portNames';
import { getPortContext } from '../getPortContext';
import { mapRPCMessageToController } from '../mapRPCMessageToController';
import type { PortMessageHandler } from '../PortRegistry';
export function createWalletMessageHandler(getWallet: () => any): PortMessageHandler { return (port, message: any) => { if (!message?.method || message.jsonrpc !== '2.0') return false; const wallet = getWallet(); if (port.name === PORT_NAMES.ethereum) { if (!isDappRpcMethod(message.method)) return false; mapRPCMessageToController(port, message, wallet.publicEthereumController, getPortContext(port)); return true; } if (port.name === PORT_NAMES.wallet) { mapRPCMessageToController(port, message, wallet, getPortContext(port)); return true; } return false; }; }

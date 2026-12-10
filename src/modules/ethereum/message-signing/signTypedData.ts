import type { ethers } from 'ethers';
import type { TypedData } from './TypedData';
import { prepareTypedData, removeUnusedTypes } from './prepareTypedData';
export async function signTypedData(value: string | TypedData, signer: ethers.Wallet) { const data = prepareTypedData(value); return signer.signTypedData(data.domain, removeUnusedTypes(data.types, data.primaryType), data.message); }

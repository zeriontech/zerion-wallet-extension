import type { TypedDataDomain, TypedDataField } from 'ethers';
export interface TypedData { domain: TypedDataDomain; types: Record<string, TypedDataField[]>; message: Record<string, unknown>; primaryType?: string }

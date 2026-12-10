import type { TypedDataDocument } from '../../../shared/types/Quote';
import type { TypedData } from './TypedData';
const domainFields = [{ name: 'name', type: 'string' }, { name: 'version', type: 'string' }, { name: 'chainId', type: 'uint256' }, { name: 'verifyingContract', type: 'address' }, { name: 'salt', type: 'bytes32' }] as const;
export function prepareTypedDataForSigning(document: TypedDataDocument): TypedData {
  const message = typeof document.message === 'string' ? JSON.parse(document.message) as Record<string, unknown> : document.message;
  const domain: Record<string, string | number> = {};
  for (const field of domainFields) { const value = document.domain[field.name]; if (value != null) domain[field.name] = field.name === 'chainId' ? Number(value) : value as string; }
  const types = document.types.EIP712Domain ? document.types : { EIP712Domain: domainFields.filter(({ name }) => name in domain).map(({ name, type }) => ({ name, type })), ...document.types };
  return { domain, types, primaryType: document.primaryType, message };
}

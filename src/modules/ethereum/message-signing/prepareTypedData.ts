import { omit } from '../../../shared/omit';
import type { TypedData } from './TypedData';
export const isPermit = ({ message }: TypedData) => Boolean(message.spender);
export function toTypedData(value: string | Partial<TypedData>): TypedData {
  if (typeof value === 'string') { try { return JSON.parse(value) as TypedData; } catch { throw new Error('Failed to parse typedData input'); } }
  if (!value.domain || !value.message || !value.types) throw new Error('typedData input object is incomplete');
  return value as TypedData;
}
export function prepareTypedData(value: string | Partial<TypedData>): TypedData { const data = toTypedData(value); return { ...data, types: omit(data.types, ['EIP712Domain']) }; }
export function sanitizeTypedData(data: TypedData): TypedData { const id = data.domain.chainId; return typeof id === 'string' && id.trim() !== id ? { ...data, domain: { ...data.domain, chainId: id.trim() } } : data; }
export function sanitizeTypedDataRaw(value: string | Partial<TypedData>) { try { return JSON.stringify(sanitizeTypedData(toTypedData(value))); } catch { return typeof value === 'string' ? value : JSON.stringify(value); } }
export function removeUnusedTypes(types: TypedData['types'], primaryType?: string) {
  const used = new Set<string>();
  const visit = (name: string) => { if (used.has(name)) return; used.add(name); for (const field of types[name] || []) visit(field.type.replace(/\[.*$/, '')); };
  if (primaryType) visit(primaryType);
  return Object.fromEntries(Object.entries(types).filter(([name]) => used.has(name)));
}

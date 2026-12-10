import { normalizeChainId } from '../../../shared/normalizeChainId';
import type { ChainId } from '../transactions/ChainId';
import type { TypedData } from './TypedData';
const fields = [['to','address'],['value','uint256'],['data','bytes'],['operation','uint8'],['safeTxGas','uint256'],['baseGas','uint256'],['gasPrice','uint256'],['gasToken','address'],['refundReceiver','address'],['nonce','uint256']];
const address = (value: unknown) => typeof value === 'string' && /^0x[\da-f]{40}$/i.test(value);
const exact = (object: object, names: string[]) => Object.keys(object).length === names.length && names.every((name) => Object.prototype.hasOwnProperty.call(object, name));
export function parseSafeTxQuantity(value: unknown): bigint | null { try { if (typeof value === 'number') return Number.isSafeInteger(value) && value >= 0 ? BigInt(value) : null; if (typeof value === 'bigint') return value >= 0n ? value : null; if (typeof value === 'string' && (/^\d+$/.test(value.trim()) || /^0x[\da-f]+$/i.test(value.trim()))) return BigInt(value.trim()); } catch {} return null; }
export function parseSafeTxChainId(value: unknown): ChainId | null { const id = parseSafeTxQuantity(value); return id && id > 0n ? normalizeChainId(id) : null; }
export function isCanonicalSafeTx(data: TypedData) {
  if (data.primaryType !== 'SafeTx' || !data.domain || !exact(data.domain, ['chainId','verifyingContract']) || !address(data.domain.verifyingContract) || !parseSafeTxChainId(data.domain.chainId)) return false;
  const safeFields = data.types?.SafeTx;
  if (!Array.isArray(safeFields) || safeFields.length !== fields.length || !fields.every(([name,type], i) => exact(safeFields[i], ['name','type']) && safeFields[i].name === name && safeFields[i].type === type)) return false;
  const domainFields = data.types.EIP712Domain;
  if (domainFields && (domainFields.length !== 2 || domainFields[0].name !== 'chainId' || domainFields[0].type !== 'uint256' || domainFields[1].name !== 'verifyingContract' || domainFields[1].type !== 'address')) return false;
  const message = data.message;
  return Boolean(message && exact(message, fields.map(([name]) => name)) && address(message.to) && address(message.gasToken) && address(message.refundReceiver) && typeof message.data === 'string' && /^0x(?:[\da-f]{2})*$/i.test(message.data) && (message.operation === 0 || message.operation === 1) && ['value','safeTxGas','baseGas','gasPrice','nonce'].every((name) => parseSafeTxQuantity(message[name]) != null));
}

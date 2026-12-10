import { TypedDataEncoder } from 'ethers';
import { isCanonicalSafeTx, parseSafeTxQuantity } from './canonicalSafeTx';
import type { TypedData } from './TypedData';
export type SafeTxCall = { to: string; value: bigint; data: `0x${string}`; operation: number; kind: 'native' | 'erc20-transfer' | 'contract-call' | 'inner-delegatecall' | 'not-decoded'; recipient?: string; amount?: bigint };
export type DecodedSafeTx = { safe: string; chainId: number; nonce: bigint; operation: 0 | 1; calls: SafeTxCall[]; batch: null | { target: string; knownMultiSendCallOnly: boolean; decoded: boolean }; refund: null | { safeTxGas: bigint; baseGas: bigint; gasPrice: bigint; gasToken: string; refundReceiver: string }; hashes: { safeTxHash: string; domainHash: string; messageHash: string } };
export const MULTISEND_CALL_ONLY_ADDRESSES = ['0x40A2aCCbd92BCA938b02010E17A5b8929b49130D','0xA1dabEF33b3B82c7814B6D82A79e50F4AC44102B','0xf220D3b4DFb23C4ade8C88E526C1353AbAcbC38F','0x9641d764fc13c8B624c04430C7356C1C7C8102e2','0x0408EF011960d02349d50286D20531229BCef773','0xA83c336B20401Af773B6219BA5027174338D1836'] as const;
function classify(to: string, value: bigint, data: `0x${string}`, operation: number): SafeTxCall {
  if (operation !== 0) return { to, value, data, operation, kind: 'inner-delegatecall' };
  if (data === '0x') return { to, value, data, operation, kind: 'native' };
  const body = data.slice(2).toLowerCase();
  return body.length === 136 && body.startsWith('a9059cbb') ? { to, value, data, operation, kind: 'erc20-transfer', recipient: `0x${body.slice(32,72)}`, amount: BigInt(`0x${body.slice(72)}`) } : { to, value, data, operation, kind: 'contract-call' };
}
function unpack(data: `0x${string}`) {
  const input = data.slice(2).toLowerCase();
  if (!input.startsWith('8d80ff0a') || input.length < 136) return null;
  const abi = input.slice(8); if (BigInt(`0x${abi.slice(0,64)}`) !== 32n) return null;
  const size = Number(BigInt(`0x${abi.slice(64,128)}`)) * 2, packed = abi.slice(128, 128 + size); if (packed.length !== size) return null;
  const calls: SafeTxCall[] = []; let cursor = 0;
  try { while (cursor < packed.length) { if (packed.length - cursor < 170) return null; const operation = parseInt(packed.slice(cursor,cursor+2),16); cursor += 2; const to = `0x${packed.slice(cursor,cursor+40)}`; cursor += 40; const value = BigInt(`0x${packed.slice(cursor,cursor+64)}`); cursor += 64; const length = Number(BigInt(`0x${packed.slice(cursor,cursor+64)}`)) * 2; cursor += 64; if (cursor + length > packed.length) return null; const callData = `0x${packed.slice(cursor,cursor+length)}` as `0x${string}`; cursor += length; calls.push(classify(to,value,callData,operation)); } } catch { return null; }
  return calls;
}
export function decodeSafeTx(value: unknown): DecodedSafeTx | null {
  if (!value || typeof value !== 'object' || !isCanonicalSafeTx(value as TypedData)) return null;
  const data = value as TypedData, chain = parseSafeTxQuantity(data.domain.chainId); if (!chain || chain > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  const normalized: Record<string, unknown> = { ...data.message }; for (const name of ['value','safeTxGas','baseGas','gasPrice','nonce']) { const parsed = parseSafeTxQuantity(data.message[name]); if (parsed == null) return null; normalized[name] = parsed; }
  const domain = { chainId: Number(chain), verifyingContract: data.domain.verifyingContract as string }, types = Object.fromEntries(Object.entries(data.types).filter(([name]) => name !== 'EIP712Domain'));
  let hashes: DecodedSafeTx['hashes']; try { hashes = { safeTxHash: TypedDataEncoder.hash(domain, types, normalized), domainHash: TypedDataEncoder.hashDomain(domain), messageHash: TypedDataEncoder.from(types).hash(normalized) }; } catch { return null; }
  const m = data.message, operation = m.operation as 0 | 1, to = m.to as string, callData = m.data as `0x${string}`, txValue = normalized.value as bigint, safeTxGas = normalized.safeTxGas as bigint, baseGas = normalized.baseGas as bigint, gasPrice = normalized.gasPrice as bigint, gasToken = m.gasToken as string, refundReceiver = m.refundReceiver as string, nonce = normalized.nonce as bigint;
  const refund = safeTxGas || baseGas || gasPrice || gasToken.toLowerCase() !== '0x0000000000000000000000000000000000000000' || refundReceiver.toLowerCase() !== '0x0000000000000000000000000000000000000000' ? { safeTxGas, baseGas, gasPrice, gasToken, refundReceiver } : null;
  if (operation === 0) return { safe: domain.verifyingContract, chainId: domain.chainId, nonce, operation, calls: [classify(to, txValue, callData, 0)], batch: null, refund, hashes };
  const known = MULTISEND_CALL_ONLY_ADDRESSES.some((address) => address.toLowerCase() === to.toLowerCase()), calls = known && txValue === 0n ? unpack(callData) : null;
  return { safe: domain.verifyingContract, chainId: domain.chainId, nonce, operation, calls: calls || [{ to, value: txValue, data: callData, operation: 1, kind: 'not-decoded' }], batch: { target: to, knownMultiSendCallOnly: known, decoded: Boolean(calls) }, refund, hashes };
}

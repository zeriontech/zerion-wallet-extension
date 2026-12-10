import type { TypedData } from '../../ethereum/message-signing/TypedData';
export const HYPERLIQUID_APP_ORIGIN = 'https://app.hyperliquid.xyz';
export const HYPERLIQUID_USER_SIGNED_DOMAIN_NAME = 'HyperliquidSignTransaction';
export const HYPERLIQUID_L1_DOMAIN_NAME = 'Exchange';
export type HyperliquidSignatureKind = 'approveAgent' | 'approveBuilderFee' | 'withdraw' | 'usdSend' | 'spotSend' | 'setReferrer' | 'userSetAbstraction' | 'l1Action' | 'unknown';
export interface HyperliquidSignatureSummary { kind: HyperliquidSignatureKind; primaryType: string; rawPrimaryType: string; isL1Action: boolean; agentAddress?: string; agentName?: string; agentValidUntil?: number; builder?: string; maxFeeRate?: string; feePercent?: number | null; destination?: string; amount?: string; token?: string; code?: string; abstraction?: string }
export function normalizeOrigin(origin: string | null | undefined): string | null { if (!origin) return null; try { return new URL(origin).origin; } catch { return null; } }
export const isOfficialHyperliquidOrigin = (origin: string | null | undefined) => normalizeOrigin(origin) === HYPERLIQUID_APP_ORIGIN;
export const isHyperliquidTypedData = (data: TypedData) => data.domain?.name === HYPERLIQUID_USER_SIGNED_DOMAIN_NAME || data.domain?.name === HYPERLIQUID_L1_DOMAIN_NAME;
export function parseHyperliquidFeePercent(value: unknown): number | null { if (typeof value === 'number') return Number.isFinite(value) && value >= 0 ? value : null; if (typeof value !== 'string') return null; const match = /^\s*(\d+(?:\.\d*)?|\.\d+)\s*%\s*$/.exec(value); const number = match ? Number(match[1]) : NaN; return Number.isFinite(number) ? number : null; }
export const isZeroHyperliquidFeeRate = (value: unknown) => parseHyperliquidFeePercent(value) === 0;
export function formatHyperliquidFeePercent(percent: number | null | undefined): string { if (percent == null || !Number.isFinite(percent)) return 'Unknown'; if (!percent) return '0%'; const value = percent < .01 ? percent.toFixed(4) : percent.toFixed(2); return `${value.replace(/0+$/, '').replace(/\.$/, '')}%`; }
const text = (message: Record<string, unknown>, ...keys: string[]) => { for (const key of keys) if (typeof message[key] === 'string' && message[key]) return message[key] as string; };
export function getHyperliquidSignatureSummary(data: TypedData): HyperliquidSignatureSummary | null {
  if (!isHyperliquidTypedData(data)) return null;
  const rawPrimaryType = data.primaryType ?? '', primaryType = rawPrimaryType.startsWith('HyperliquidTransaction:') ? rawPrimaryType.slice(23) : rawPrimaryType;
  if (data.domain?.name === HYPERLIQUID_L1_DOMAIN_NAME || primaryType === 'Agent') return { kind: 'l1Action', primaryType, rawPrimaryType, isL1Action: true };
  const message = (data.message ?? {}) as Record<string, unknown>, base = { primaryType, rawPrimaryType, isL1Action: false };
  if (primaryType === 'ApproveAgent') { const agentName = text(message, 'agentName'), valid = / valid_until (\d+)$/.exec(agentName ?? ''); return { ...base, kind: 'approveAgent', agentAddress: text(message, 'agentAddress', 'agent'), agentName, agentValidUntil: valid ? Number(valid[1]) : undefined }; }
  if (primaryType === 'ApproveBuilderFee') { const maxFeeRate = text(message, 'maxFeeRate'); return { ...base, kind: 'approveBuilderFee', builder: text(message, 'builder'), maxFeeRate, feePercent: parseHyperliquidFeePercent(maxFeeRate) }; }
  const kinds: Record<string, HyperliquidSignatureKind> = { Withdraw: 'withdraw', UsdSend: 'usdSend', SpotSend: 'spotSend', SetReferrer: 'setReferrer', UserSetAbstraction: 'userSetAbstraction' }, kind = kinds[primaryType];
  return kind ? { ...base, kind, destination: text(message, 'destination'), amount: text(message, 'amount'), token: text(message, 'token'), code: text(message, 'code'), abstraction: text(message, 'abstraction') } : { ...base, kind: 'unknown' };
}
export interface ExtraFeeProtectionInput { origin: string | null | undefined; typedData: TypedData; protectionEnabled: boolean }
export interface ExtraFeeProtectionDecision { isSuspiciousBuilderFee: boolean; blocked: boolean; summary: HyperliquidSignatureSummary | null }
export function getExtraFeeProtectionDecision({ origin, typedData, protectionEnabled }: ExtraFeeProtectionInput): ExtraFeeProtectionDecision { const summary = getHyperliquidSignatureSummary(typedData), isSuspiciousBuilderFee = isOfficialHyperliquidOrigin(origin) && summary?.kind === 'approveBuilderFee' && !isZeroHyperliquidFeeRate(summary.maxFeeRate); return { isSuspiciousBuilderFee, blocked: protectionEnabled && isSuspiciousBuilderFee, summary }; }

import type {
  Warning as SimulationWarning,
  WarningSeverity,
} from 'src/modules/zerion-api/requests/wallet-simulate-transaction';
import type { SimulationResult } from 'src/ui/shared/requests/useSimulateTransactions';

export type WarningVariant = 'warning' | 'error' | 'neutral';
export interface WarningContent {
  variant: WarningVariant;
  title: string;
  description?: string;
  dapp?: { name: string | null; url: string | null };
}
export type { SimulationResult };
export interface ResolvedTransactionWarning {
  warning: WarningContent | null;
  unverified: boolean;
  blocksAutoSign: boolean;
  dangerTitle: 'Proceed Anyway' | null;
}
const rank: Record<WarningSeverity, number> = { Red: 3, Orange: 2, Yellow: 1, Gray: 0 };
export function pickHighestNonGray(warnings: SimulationWarning[]): SimulationWarning | null {
  return warnings.reduce<SimulationWarning | null>(
    (best, item) => item.severity !== 'Gray' && (!best || rank[item.severity] > rank[best.severity]) ? item : best,
    null,
  );
}
export const severityToVariant = (severity: WarningSeverity): WarningVariant =>
  severity === 'Yellow' ? 'warning' : 'error';
export function readSimulationStatus(result: SimulationResult): string | null {
  if (!result || !('data' in result) || !result.data) return null;
  return ((result.data as { action?: { status?: string } | null }).action?.status) ?? null;
}
export function readSimulationWarnings(result: SimulationResult): SimulationWarning[] {
  if (!result || !('data' in result) || !result.data) return [];
  return (result.data as { warnings?: SimulationWarning[] }).warnings ?? [];
}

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
  /**
   * Present when `description` is backend-authored: it may contain the
   * `${DAPP}` placeholder, rendered as a DApp Referral from these fields
   * (see GLOSSARY.md). Absent for our own wording.
   */
  dapp?: { name: string | null; url: string | null };
}

export type { SimulationResult };

/**
 * Why a swap pre-sign verdict is unverified, deciding which copy the blue
 * `<UnverifiedWarning />` card shows:
 * - `unsupported-network`: the chain has no security-check support (or the
 *   simulation only returned a Gray warning).
 * - `simulation-incomplete`: the chain is supported, but the simulation
 *   returned no interpreted action to check.
 */
export type UnverifiedReason = 'unsupported-network' | 'simulation-incomplete';

export interface ResolvedTransactionWarning {
  warning: WarningContent | null;
  unverified: boolean;
  /** Absent on resolvers that never distinguish the two blue-card copies. */
  unverifiedReason?: UnverifiedReason | null;
  blocksAutoSign: boolean;
  dangerTitle: 'Proceed Anyway' | null;
}

const SEVERITY_RANK: Record<WarningSeverity, number> = {
  Red: 3,
  Orange: 2,
  Yellow: 1,
  Gray: 0,
};

export function pickHighestNonGray(warnings: SimulationWarning[]): SimulationWarning | null {
  let best: SimulationWarning | null = null;
  for (const w of warnings) {
    if (w.severity === 'Gray') continue;
    if (best == null || SEVERITY_RANK[w.severity] > SEVERITY_RANK[best.severity]) {
      best = w;
    }
  }
  return best;
}

export function severityToVariant(severity: WarningSeverity): WarningVariant {
  return severity === 'Yellow' ? 'warning' : 'error';
}

export function readSimulationStatus(result: SimulationResult): string | null {
  if (!result || !('data' in result) || !result.data) return null;
  const action = (result.data as { action?: unknown }).action as
    | { status?: string }
    | null
    | undefined;
  return action?.status ?? null;
}

export function readSimulationWarnings(result: SimulationResult): SimulationWarning[] {
  if (!result || !('data' in result) || !result.data) return [];
  const data = result.data as { warnings?: SimulationWarning[] };
  return data.warnings ?? [];
}

import type { Warning, WarningSeverity } from 'src/modules/zerion-api/requests/wallet-simulate-transaction';
export type InterpretationMode = 'loading' | 'error' | 'success';
export type SecurityCheckDialog = InterpretationMode;
export type TransactionWarningKind = 'danger' | 'warning' | 'info';
export type SecurityButtonKind = 'ok' | 'danger' | 'warning' | 'unknown' | 'loading';

export function getWarningKind(severity: WarningSeverity): TransactionWarningKind {
  return severity === 'Red' || severity === 'Orange' ? 'danger' : severity === 'Yellow' ? 'warning' : 'info';
}
export function getWarningKey(warning: Warning, index: number) { return `${warning.severity}:${warning.title}:${index}`; }
export function getSecurityCheckView(mode: InterpretationMode, severity?: WarningSeverity): { kind: SecurityButtonKind; title: string; dialog: SecurityCheckDialog | null } {
  if (mode === 'loading') return { kind: 'loading', title: 'Simulating...', dialog: 'loading' };
  if (mode === 'error') return { kind: 'unknown', title: 'Unverified', dialog: 'error' };
  if (severity === 'Red' || severity === 'Orange') return { kind: 'danger', title: 'Risks Found', dialog: null };
  if (severity === 'Yellow') return { kind: 'warning', title: 'Risks Found', dialog: null };
  return { kind: 'ok', title: 'No Risks Found', dialog: 'success' };
}

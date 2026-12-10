import React from 'react';
import type { Warning } from 'src/modules/zerion-api/requests/wallet-simulate-transaction';
import { WarningList } from './WarningList';
export function hasCriticalWarning(warnings?: Warning[] | null) { return Boolean(warnings?.some((warning) => warning.severity === 'Red' || warning.severity === 'Orange')); }
export function InterpretationSecurityCheck({ warnings = [], children }: { warnings?: Warning[]; children?: React.ReactNode; [key: string]: unknown }) { return <section>{children}<WarningList warnings={warnings} /></section>; }

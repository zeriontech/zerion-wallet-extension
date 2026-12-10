export type PerpsActivityKind = 'perps-open' | 'perps-add' | 'perps-close' | 'perps-withdraw'; export type PerpsActivityTerminal = 'success' | 'error';
export interface PerpsActivitySession { kind: PerpsActivityKind; label: string; coin: string | null; terminal?: PerpsActivityTerminal; text?: string; error?: Error }
let session: PerpsActivitySession | null = null; const listeners = new Set<() => void>(); const emit = () => listeners.forEach((x) => x());
export const getSession = () => session; export function subscribe(listener: () => void) { listeners.add(listener); return () => listeners.delete(listener); }
export function start(value: { kind: PerpsActivityKind; label: string; coin: string | null }) { session = value; emit(); }
export function advance({ label }: { label: string }) { if (session) session = { ...session, label }; emit(); }
export function succeed({ text }: { text: string }) { if (session) session = { ...session, terminal: 'success', text }; emit(); }
export function fail(error: Error) { if (session) session = { ...session, terminal: 'error', error }; emit(); }
export function reset() { session = null; emit(); }

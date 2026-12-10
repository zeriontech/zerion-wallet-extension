import type { SignTransactionResult } from '../../shared/types/SignTransactionResult';
import type { TransactionContextParams } from '../../shared/types/SignatureContextParams';
import { retryWithBackoff } from '../../shared/retryWithBackoff';
import { wait } from '../../shared/wait';
import { emitter } from '../events';
export const HASH_REPORT_WAIT_MS = 5000;
export const REPORT_MEMORY_TTL_MS = 1_800_000;
export const SWAP_REPORT_ATTEMPTS = 4;
export const SWAP_REPORT_BASE_DELAY_MS = 1000;
export const SIGN_REPORT_ATTEMPTS = 3;
export const SIGN_REPORT_RETRY_MS = 3000;
export type ExecuteOrderPayload = { quoteId: string; signatureSwap: string; signatureApprove?: string };
type ExecuteOrderResponse = { data?: { orderId?: string | null } | null };
type ExecuteOrder = (payload: ExecuteOrderPayload) => Promise<ExecuteOrderResponse>;
export const toReportedHash = (hash: string) => hash.startsWith('0x') ? hash.toLowerCase() : hash;
export function buildHashReportPayload({ quoteId, swapHash, approveHash }: { quoteId: string; swapHash: string; approveHash?: string | null }): ExecuteOrderPayload {
  return { quoteId, signatureSwap: toReportedHash(swapHash), ...(approveHash ? { signatureApprove: toReportedHash(approveHash) } : {}) };
}
export async function reportWithRetry<T>(fn: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) try { return await fn(); } catch (error) { if (attempt === SIGN_REPORT_ATTEMPTS) throw error; await wait(SIGN_REPORT_RETRY_MS); }
}
type StoredReport = { orderId: Promise<string | null>; provide: (value: Promise<string | null>) => void; expiresAt: number };
export class SwapHashReporter {
  private approvals = new Map<string, { hash: string; expiresAt: number }>();
  private reports = new Map<string, StoredReport>();
  constructor(private executeOrder: ExecuteOrder) {}
  addListeners() { return emitter.on('transactionSent', (result, context) => { void this.handleTransactionSent(result, context); }); }
  handleTransactionSent(result: SignTransactionResult, context: { mode: 'default' | 'testnet' } & Pick<TransactionContextParams, 'orderReport'>): Promise<string | null> | null {
    const report = context.orderReport;
    if (!report?.quoteId || context.mode === 'testnet') return null;
    const raw = result as unknown as { evm?: { hash?: string }; solana?: { signature?: string } | { signature?: string }[] };
    const hash = raw.evm?.hash || (Array.isArray(raw.solana) ? raw.solana[0]?.signature : raw.solana?.signature);
    if (!hash) return null;
    this.prune();
    const normalized = toReportedHash(hash);
    if (report.role === 'approve') { this.approvals.set(report.quoteId, { hash: normalized, expiresAt: Date.now() + REPORT_MEMORY_TTL_MS }); return null; }
    const payload = buildHashReportPayload({ quoteId: report.quoteId, swapHash: normalized, approveHash: report.role === 'swap' ? this.approvals.get(report.quoteId)?.hash : null });
    return this.track(normalized, payload, report.role === 'step' ? reportWithRetry : (fn) => retryWithBackoff(fn, { attempts: SWAP_REPORT_ATTEMPTS, baseDelayMs: SWAP_REPORT_BASE_DELAY_MS }));
  }
  async getReportedOrderId(swapHash: string): Promise<string | null> {
    let timer: ReturnType<typeof setTimeout>;
    const timeout = new Promise<null>((resolve) => { timer = setTimeout(resolve, HASH_REPORT_WAIT_MS, null); });
    try { return await Promise.race([this.getReport(toReportedHash(swapHash)).orderId, timeout]); } finally { clearTimeout(timer!); }
  }
  private getReport(hash: string) {
    let item = this.reports.get(hash);
    if (!item) {
      let provide!: StoredReport['provide'];
      const orderId = new Promise<string | null>((resolve) => { provide = resolve; });
      item = { orderId, provide, expiresAt: Date.now() + REPORT_MEMORY_TTL_MS };
      this.reports.set(hash, item);
    }
    return item;
  }
  private track(hash: string, payload: ExecuteOrderPayload, retry: (fn: () => Promise<ExecuteOrderResponse>) => Promise<ExecuteOrderResponse>) {
    const orderId = retry(() => this.executeOrder(payload)).then((response) => response.data?.orderId ?? null, (error) => { console.error(`[SwapHashReporter] execute-order failed: quoteId=${payload.quoteId} hash=${hash.slice(0, 10)} ${error instanceof Error ? error.name : 'unknown error'}`); return null; });
    this.getReport(hash).provide(orderId);
    return orderId;
  }
  private prune() {
    const now = Date.now();
    for (const map of [this.approvals, this.reports]) for (const [key, value] of map) if (value.expiresAt <= now) map.delete(key);
  }
}

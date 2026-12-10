import { useCallback, useEffect, useRef, useState } from 'react';
import { isDeviceAccount } from 'src/shared/types/validators';
import {
  cancelFollowUp,
  getFollowUpOutcome,
  hasFollowUp,
  subscribeFollowUp,
} from '../orderFollowUp/followUpStore';
import type { OrderOutcome } from '../orderFollowUp/followSubmittedOrder';
import { getQueue, getQueues, subscribeChange, subscribeQueueEvent } from '../store';
import type { SignStep, ToasterView } from '../types';

export type TerminalKind = 'success' | 'failed' | 'submitted' | 'complete';
export const dissolvesAutomatically = (terminal: TerminalKind) =>
  terminal === 'success' || terminal === 'failed';
export interface ActiveStepView {
  toaster?: ToasterView;
  hash: string | null;
  explorerUrl?: string | null;
}
export interface ToasterSessionState {
  visible: boolean;
  x: number;
  n: number;
  current: ActiveStepView | null;
  terminal: TerminalKind | null;
  contentKey: number;
  sessionKey: number;
  activeQueueId: string | null;
  pendingQueueCount: number;
}
export interface ToasterSession extends ToasterSessionState {
  setHovered: (hovered: boolean) => void;
  dismiss: () => void;
}
const initial: ToasterSessionState = {
  visible: false,
  x: 0,
  n: 0,
  current: null,
  terminal: null,
  contentKey: 0,
  sessionKey: 0,
  activeQueueId: null,
  pendingQueueCount: 0,
};
const terminalFor = (outcome: OrderOutcome): TerminalKind => outcome.kind;

export function useToasterSession(): ToasterSession {
  const [state, setState] = useState(initial);
  const latest = useRef(state);
  latest.current = state;
  const counted = useRef(new Set<string>());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdown = useRef<{ remaining: number; started: number } | null>(null);
  const hovered = useRef(false);
  const following = useRef<string | null>(null);
  const clearTimer = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    countdown.current = null;
  }, []);
  const hide = useCallback(() => {
    timer.current = null;
    countdown.current = null;
    following.current = null;
    counted.current.clear();
    setState((old) => ({ ...initial, contentKey: old.contentKey, sessionKey: old.sessionKey }));
  }, []);
  const schedule = useCallback((delay: number) => {
    clearTimer();
    countdown.current = { remaining: delay, started: Date.now() };
    if (!hovered.current) timer.current = setTimeout(hide, delay);
  }, [clearTimer, hide]);
  const setHovered = useCallback((value: boolean) => {
    if (hovered.current === value) return;
    hovered.current = value;
    const pending = countdown.current;
    if (value) {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      if (pending) pending.remaining = Math.max(0, pending.remaining - Date.now() + pending.started);
    } else if (pending) {
      pending.remaining = Math.max(1000, pending.remaining);
      pending.started = Date.now();
      timer.current = setTimeout(hide, pending.remaining);
    }
  }, [hide]);
  const dismiss = useCallback(() => {
    const queueId = latest.current.activeQueueId;
    clearTimer();
    hide();
    if (queueId) cancelFollowUp(queueId);
  }, [clearTimer, hide]);

  useEffect(() => {
    const pendingCount = () => getQueues().filter((queue) =>
      queue.run.state === 'pending' && !isDeviceAccount(queue.options.wallet)).length;
    const silentHide = () => {
      setState((old) => ({
        ...old,
        visible: false,
        current: null,
        activeQueueId: null,
        pendingQueueCount: 0,
      }));
      counted.current.clear();
      clearTimer();
    };
    const finish = (queueId: string, index: number, kind: 'success' | 'failed' | 'dismissed' | 'placed') => {
      const last = index >= (getQueue(queueId)?.steps.length ?? 1) - 1;
      if (last && (kind === 'success' || kind === 'placed') && hasFollowUp(queueId)) {
        following.current = queueId;
        const outcome = getFollowUpOutcome(queueId);
        if (outcome) apply(queueId, outcome);
      } else if (last && kind === 'placed') schedule(3000);
      else if (last && kind === 'dismissed') silentHide();
      else if (last || kind === 'failed') {
        setState((old) => ({ ...old, terminal: kind === 'success' ? 'success' : 'failed', contentKey: old.contentKey + 1 }));
        schedule(3500);
      }
    };
    const apply = (queueId: string, outcome: OrderOutcome) => {
      if (following.current !== queueId || latest.current.activeQueueId !== queueId) return;
      const terminal = terminalFor(outcome);
      setState((old) => {
        if (!old.current || old.activeQueueId !== queueId) return old;
        const current = outcome.kind === 'success'
          ? { ...old.current, hash: outcome.hash ?? old.current.hash, explorerUrl: outcome.explorerUrl ?? old.current.explorerUrl }
          : old.current;
        return { ...old, current, terminal, contentKey: old.contentKey + 1 };
      });
      if (dissolvesAutomatically(terminal)) {
        following.current = null;
        schedule(3500);
      } else clearTimer();
    };
    const offEvents = subscribeQueueEvent((queueId, event) => {
      const queue = getQueue(queueId);
      if (queue && isDeviceAccount(queue.options.wallet)) return;
      if (event.type === 'step-start') {
        clearTimer();
        following.current = null;
        const key = `${queueId}:${event.index}`;
        const fresh = !counted.current.has(key);
        counted.current.add(key);
        const step: SignStep | undefined = queue?.steps[event.index];
        setState((old) => old.visible
          ? { ...old, x: fresh ? old.x + 1 : old.x, n: fresh ? old.n + 1 : old.n, current: { toaster: step?.toaster, hash: null }, terminal: null, contentKey: old.contentKey + 1, activeQueueId: queueId, pendingQueueCount: pendingCount() }
          : { ...initial, visible: true, x: 1, n: 1, current: { toaster: step?.toaster, hash: null }, contentKey: old.contentKey + 1, sessionKey: old.sessionKey + 1, activeQueueId: queueId, pendingQueueCount: pendingCount() });
      } else if (event.type === 'step-pending') {
        setState((old) => old.current && old.activeQueueId === queueId
          ? { ...old, current: { ...old.current, hash: event.txHash } }
          : old);
      } else if (event.type === 'step-success')
        finish(queueId, event.index, 'order' in event.result ? 'placed' : 'success');
      else if (event.type === 'step-error') finish(queueId, event.index, 'failed');
      else if (event.type === 'queue-aborted')
        finish(queueId, event.index, event.reason === 'user-dismissed' ? 'dismissed' : 'failed');
    });
    const offChanges = subscribeChange(() => setState((old) => {
      const count = pendingCount();
      return count === old.pendingQueueCount ? old : { ...old, pendingQueueCount: count };
    }));
    const offFollow = subscribeFollowUp((queueId, outcome) => outcome && apply(queueId, outcome));
    return () => {
      offEvents(); offChanges(); offFollow(); clearTimer();
    };
  }, [clearTimer, hide, schedule]);
  return { ...state, setHovered, dismiss };
}

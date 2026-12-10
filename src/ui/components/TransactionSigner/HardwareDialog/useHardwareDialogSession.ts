import { useEffect, useState } from 'react';
import { isDeviceAccount } from 'src/shared/types/validators';
import type { Step, StepStatus } from '../../TransactionStepper';
import { getQueue, subscribeQueueEvent } from '../store';
import type { ToasterView } from '../types';

type QueueTerminal = 'success' | 'failed' | 'aborted' | null;
export interface HardwareDialogSession {
  visible: boolean; queueId: string | null; steps: Step[]; activeIndex: number;
  activeStatus: StepStatus; activeView: ToasterView | null; orderPlaced: boolean;
  terminal: QueueTerminal; errorMessage: string | null;
}
const initial: HardwareDialogSession = { visible: false, queueId: null, steps: [], activeIndex: 0, activeStatus: 'waiting', activeView: null, orderPlaced: false, terminal: null, errorMessage: null };

export function useHardwareDialogSession(): HardwareDialogSession & { reset: () => void } {
  const [state, setState] = useState(initial);
  useEffect(() => subscribeQueueEvent((queueId, event) => {
    const queue = getQueue(queueId);
    if (queue && !isDeviceAccount(queue.options.wallet)) return;
    if (event.type === 'step-start') {
      const steps = queue?.steps.map((step, index) => ({ label: step.toaster?.kind ?? 'Sign', status: (index === event.index ? 'signing' : 'waiting') as StepStatus })) ?? [];
      setState({ visible: true, queueId, steps, activeIndex: event.index, activeStatus: 'signing', activeView: queue?.steps[event.index]?.toaster ?? null, orderPlaced: false, terminal: null, errorMessage: null });
      return;
    }
    setState((current) => {
      if (current.queueId !== queueId) return current;
      if (event.type === 'queue-done') return { ...current, terminal: 'success' };
      if (event.type === 'queue-aborted') return { ...current, terminal: 'aborted' };
      if (!('index' in event)) return current;
      const status: StepStatus = event.type === 'step-error' ? 'failed' : event.type === 'step-success' ? 'confirmed' : event.type === 'step-pending' || event.type === 'step-order-placed' ? 'pending' : 'signing';
      const steps = current.steps.map((step, index) => index === event.index ? { ...step, status } : step);
      return { ...current, steps, activeIndex: event.index, activeStatus: status, orderPlaced: current.orderPlaced || event.type === 'step-order-placed', terminal: event.type === 'step-error' ? 'failed' : current.terminal, errorMessage: event.type === 'step-error' ? event.error.message : current.errorMessage };
    });
  }), []);
  return { ...state, reset: () => setState(initial) };
}

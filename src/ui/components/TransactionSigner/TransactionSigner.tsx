import React, { useEffect, useRef } from 'react';
import { getQueues, subscribeChange } from './store';
import { runQueue } from './runQueue';
import { runStep } from './runStep';
import { startOrderFollowUps } from './orderFollowUp/followOrders';
import { TransactionToaster } from './Toaster/TransactionToaster';
import { HardwareDialog } from './HardwareDialog/HardwareDialog';

export function TransactionSigner() {
  const running = useRef<string | null>(null);
  useEffect(() => startOrderFollowUps(), []);
  useEffect(() => {
    const runNext = () => {
      if (running.current) return;
      const queue = getQueues().find(({ run }) => run.state === 'pending');
      if (!queue) return;
      running.current = queue.queueId;
      void runQueue(queue, runStep).finally(() => { running.current = null; runNext(); });
    };
    runNext();
    return subscribeChange(runNext);
  }, []);
  return <><TransactionToaster /><HardwareDialog ledgerDialogOpen={false} /></>;
}

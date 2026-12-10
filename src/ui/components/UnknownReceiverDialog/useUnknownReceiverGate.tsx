import React, { useCallback, useState } from 'react';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import type { SimulationResult } from 'src/ui/shared/requests/useSimulateTransactions';
import type { WarningContent } from '../PreSignWarning';
import { UnknownReceiverDialog } from './UnknownReceiverDialog';
import { useReceiverFamiliarity } from './useReceiverFamiliarity';

export function useUnknownReceiverGate({ senderAddress, to, network, warning, sign, onIntercept }: {
  senderAddress: string; to: string | null | undefined; network: NetworkInfo | null; warning: WarningContent | null;
  sign: (result: SimulationResult) => void; onIntercept?: () => void;
}): { guardedSign: (result: SimulationResult) => void; dialog: React.ReactNode } {
  const familiarity = useReceiverFamiliarity(to);
  const [pending, setPending] = useState<SimulationResult>(null);
  const [open, setOpen] = useState(false);
  const guardedSign = useCallback((result: SimulationResult) => {
    if (!to || familiarity === 'known') sign(result);
    else { setPending(result); setOpen(true); onIntercept?.(); }
  }, [to, familiarity, sign, onIntercept]);
  const confirm = useCallback(() => { setOpen(false); sign(pending); }, [sign, pending]);
  return { guardedSign, dialog: <UnknownReceiverDialog open={open} onClose={() => setOpen(false)} senderAddress={senderAddress} receiverAddress={to ? normalizeAddress(to) : ''} network={network} addressAction={pending?.data?.action ?? null} warning={warning} onConfirm={confirm} /> };
}

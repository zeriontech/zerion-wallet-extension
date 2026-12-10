import { useCallback, useEffect, useRef } from 'react';
import { nanoid } from 'nanoid';
import { isRpcRequest, isRpcResponse } from 'src/shared/custom-rpc';
import { isAllowedMessage } from 'src/ui/pages/HardwareWalletConnection/shared/isAllowedMessage';
import { setLedgerIframeController, type LedgerIframeController, type LedgerSignParams } from './handle';

export function useLedgerIframeController({ onShowTroubleshooting, onHideTroubleshooting }: {
  onShowTroubleshooting: () => void; onHideTroubleshooting: () => void;
}): { iframeRef: React.MutableRefObject<HTMLIFrameElement | null> } {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const params = useRef<LedgerSignParams>({});
  const setSignParams = useCallback((partial: LedgerSignParams) => {
    params.current = { ...params.current, ...partial };
    iframeRef.current?.contentWindow?.postMessage({ id: nanoid(), method: 'ledger/setSignParams', params: params.current }, '*');
  }, []);
  useEffect(() => {
    const controller: LedgerIframeController = {
      getContentWindow: () => iframeRef.current?.contentWindow ?? null,
      setSignParams,
      cancelInFlight: () => iframeRef.current?.contentWindow?.postMessage({ id: nanoid(), method: 'ledger/sign/cancel', params: {} }, '*'),
    };
    setLedgerIframeController(controller);
    return () => setLedgerIframeController(null);
  }, [setSignParams]);
  useEffect(() => {
    const listener = (event: MessageEvent) => {
      if (!iframeRef.current || !isAllowedMessage(event, iframeRef.current)) return;
      if (isRpcResponse(event.data)) return onHideTroubleshooting();
      if (!isRpcRequest(event.data)) return;
      if (['ledger/sign/notConnected', 'ledger/sign/interactionRequested'].includes(event.data.method)) onShowTroubleshooting();
      if (['ledger/sign/success', 'ledger/sign/resume', 'ledger/sign/error', 'ledger/sign/cancel'].includes(event.data.method)) onHideTroubleshooting();
    };
    window.addEventListener('message', listener);
    return () => window.removeEventListener('message', listener);
  }, [onHideTroubleshooting, onShowTroubleshooting]);
  return { iframeRef };
}

import React, { useEffect, useRef } from 'react';
import { Route, Routes, useNavigate, useSearchParams } from 'react-router-dom';
import { isRpcRequest } from 'src/shared/custom-rpc';
import type { LedgerAccountImport } from 'src/ui/hardware-wallet/types';
import { verifyLedgerAccountImport } from 'src/ui/hardware-wallet/types';
import { LedgerIframe } from 'src/ui/hardware-wallet/LedgerIframe';
import { accountPublicRPCPort, walletPort } from 'src/ui/shared/channels';
import { useAllSignerOrHwAddresses } from 'src/ui/shared/requests/useAllExistingAddresses';
import { setCurrentAddress } from 'src/ui/shared/requests/setCurrentAddress';
import { isAllowedMessage } from './shared/isAllowedMessage';
import { getWalletInfo } from './shared/getWalletInfo';
import { ImportSuccess } from './ImportSuccess';

export function FrameLayout({ children, showBackButton }: React.PropsWithChildren<{ showBackButton?: boolean }>) {
  return <main>{showBackButton && <button type="button" onClick={() => history.back()}>Back</button>}{children}</main>;
}
export function HardwareWalletConnectionStart({ onImport }: { onImport?(params: LedgerAccountImport): void }) {
  const [search] = useSearchParams(); const navigate = useNavigate();
  const iframe = useRef<HTMLIFrameElement | null>(null);
  const addresses = useAllSignerOrHwAddresses();
  useEffect(() => {
    const handler = async (event: MessageEvent) => {
      if (!iframe.current || !isAllowedMessage(event, iframe.current) || !isRpcRequest(event.data)) return;
      const { method, params, id } = event.data;
      if (method === 'ledger/connect') navigate(search.get('next') || '/', { replace: search.get('replaceAfterRedirect') === 'true' });
      if (method === 'ledger/import') {
        verifyLedgerAccountImport(params);
        if (onImport) onImport(params);
        else {
          const result = await walletPort.request<'uiImportHardwareWallet', LedgerAccountImport, { address: string }>('uiImportHardwareWallet', params);
          await accountPublicRPCPort.request('saveUserAndWallet', undefined);
          await setCurrentAddress({ address: result.address });
          const next = new URLSearchParams({ next: search.get('next') || '/' });
          params.accounts.forEach(({ address }) => next.append('address', address));
          navigate(`import-success?${next}`);
        }
      }
      if (method === 'wallet-info') {
        const result = await getWalletInfo((params as { address: string }).address, 'usd');
        iframe.current?.contentWindow?.postMessage({ id, result }, '*');
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [navigate, onImport, search]);
  return <LedgerIframe ref={iframe} appSearchParams={new URLSearchParams({ strategy: search.get('strategy') || 'import', 'existingAddresses[]': addresses?.join(',') ?? '' }).toString()} />;
}
export function HardwareWalletConnection() { return <Routes><Route path="/" element={<FrameLayout showBackButton><HardwareWalletConnectionStart /></FrameLayout>} /><Route path="/import-success" element={<FrameLayout><ImportSuccess /></FrameLayout>} /></Routes>; }

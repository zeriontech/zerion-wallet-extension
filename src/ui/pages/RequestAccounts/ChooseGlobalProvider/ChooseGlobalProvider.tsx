import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { invariant } from 'src/shared/invariant';
import type { GlobalPreferences } from 'src/shared/types/GlobalPreferences';
import { createInjectionPreference, TurnOffDuration } from 'src/ui/components/PauseInjection/actions';
import { walletPort, windowPort } from 'src/ui/shared/channels';

export function ChooseGlobalProvider({ origin, onConfirm, onReject }: { origin: string; onConfirm: () => void; onReject: () => void }) {
  return <main style={{ display: 'grid', placeContent: 'center', flexGrow: 1 }}>
    <section><h1>Connect to</h1><p>{new URL(origin).hostname}</p>
      <button type="button" onClick={onConfirm}>Continue with Zerion</button>
      <button type="button" onClick={async () => {
        const preferences = await walletPort.request<string, undefined, GlobalPreferences>('getGlobalPreferences');
        await walletPort.request('setGlobalPreferences', { preferences: createInjectionPreference(preferences, { origin, duration: TurnOffDuration.forever }) });
        await new Promise((resolve) => setTimeout(resolve, 100));
        onReject();
      }}>Use Other Wallet</button>
    </section>
  </main>;
}

export function ChooseGlobalProviderGuard({ children }: React.PropsWithChildren) {
  const [params, setParams] = useSearchParams();
  const origin = params.get('origin');
  const windowId = params.get('windowId');
  invariant(origin, 'origin get-parameter is required');
  invariant(windowId, 'windowId get-parameter is required');
  if (params.get('nonEip6963Request') !== 'yes' || params.get('providerSelected') === 'yes') return children;
  return <ChooseGlobalProvider origin={origin} onConfirm={() => setParams((current) => {
    const next = new URLSearchParams(current);
    next.set('providerSelected', 'yes');
    return next;
  }, { replace: true })} onReject={() => void windowPort.reject(windowId)} />;
}

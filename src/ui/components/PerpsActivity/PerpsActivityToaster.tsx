import React, { useEffect, useState } from 'react';
import { getSession, reset, subscribe } from 'src/modules/hyperliquid/perpsActivityStore';

const pendingTitle = { 'perps-open': 'Opening position', 'perps-add': 'Adding margin', 'perps-close': 'Closing position', 'perps-withdraw': 'Withdrawing' } as const;
export function PerpsActivityToaster() {
  const [session, setSession] = useState(getSession);
  useEffect(() => {
    const unsubscribe = subscribe(() => setSession(getSession()));
    return () => { unsubscribe(); };
  }, []);
  useEffect(() => {
    if (!session?.terminal) return;
    const timer = setTimeout(reset, 3500);
    return () => clearTimeout(timer);
  }, [session?.terminal]);
  if (!session) return null;
  const title = session.terminal === 'success' ? 'Completed' : session.terminal === 'error' ? 'Failed' : pendingTitle[session.kind];
  return <aside role="status"><strong>{title}</strong><span>{session.text || session.label}</span>{session.coin ? <small>{session.coin}</small> : null}<button type="button" onClick={reset}>×</button></aside>;
}

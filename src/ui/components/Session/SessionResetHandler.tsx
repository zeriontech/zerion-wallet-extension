import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { isObj } from 'src/shared/isObj';
import { walletPort } from 'src/ui/shared/channels';
import { emitter } from 'src/ui/shared/events';
export function SessionResetHandler() {
  const navigate = useNavigate();
  const location = useLocation();
  const pathname = useRef(location.pathname);
  pathname.current = location.pathname;
  useEffect(() => {
    const listener = (message: unknown) => {
      if (isObj(message) && message.payload === 'session-logout') {
        emitter.emit('sessionLogout');
        if (pathname.current !== '/login') navigate('/login');
      }
    };
    const port = walletPort.port;
    if (!port) return;
    port.onMessage.addListener(listener);
    return () => port.onMessage.removeListener(listener);
  }, [navigate]);
  return null;
}

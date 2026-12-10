import { useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import { walletPort } from 'src/ui/shared/channels';
export function InactivityDetector() {
  const location = useLocation();
  const { mutate } = useMutation({ mutationFn: () => walletPort.request('userHeartbeat') });
  useEffect(() => {
    const heartbeat = () => mutate();
    document.addEventListener('click', heartbeat);
    return () => document.removeEventListener('click', heartbeat);
  }, [mutate]);
  useEffect(() => { mutate(); }, [location, mutate]);
  return null;
}

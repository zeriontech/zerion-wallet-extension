import { useQuery } from '@tanstack/react-query';
import { walletPort } from '../channels';
export function useBackupTodosCount() {
  return (
    (useQuery({
      queryKey: ['wallet/getNoBackupCount'],
      queryFn: () => walletPort.request('getNoBackupCount'),
    }).data as number) ?? 0
  );
}

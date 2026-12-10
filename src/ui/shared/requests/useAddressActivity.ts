import { useQuery } from '@tanstack/react-query';
import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.client';
import type { BackendSourceParams } from 'src/modules/zerion-api/shared';
export function useAddressActivity(params: any, { source }: BackendSourceParams, { enabled = true, keepPreviousData = false } = {}) { return useQuery({ queryKey: ['walletCheckActivity', params, source], queryFn: () => ZerionAPI.walletCheckActivity(params, { source }), enabled: enabled && params.addresses.length > 0, keepPreviousData, staleTime: 20000 }); }

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { walletPort } from '../channels';
import { getActiveTabOrigin } from './getActiveTabOrigin';
export function useIsConnectedToActiveTab(address: string) { const tab = useQuery({ queryKey: ['activeTab/origin'], queryFn: getActiveTabOrigin }); const origin = tab.data?.tabOrigin; return useQuery({ queryKey: ['isAccountAvailableToOrigin', address, origin], queryFn: () => origin ? walletPort.request('isAccountAvailableToOrigin', { address, origin }) : null, enabled: Boolean(origin) }); }
export function IsConnectedToActiveTab({ address, render }: { address: string; render(value: ReturnType<typeof useIsConnectedToActiveTab>): JSX.Element }) { return render(useIsConnectedToActiveTab(address)); }

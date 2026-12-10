import React, { forwardRef } from 'react';

export const ALL_NETWORKS_TAB_ID = 'all';
export interface NetworkOption { chainId: string; name: string; iconUrl: string }

export const NetworkChips = forwardRef<HTMLDivElement, {
  networks: NetworkOption[];
  onOpenNetworkSelector: () => void;
  showAllTab?: boolean;
  showNetworkSelectorTrigger?: boolean;
  mode?: 'tablist' | 'grid';
}>(function NetworkChips({ networks, onOpenNetworkSelector, showAllTab = true, showNetworkSelectorTrigger = true }, ref) {
  return <div ref={ref} role="tablist" aria-label="Filter by network">
    {showAllTab ? <button role="tab" data-chain-id={ALL_NETWORKS_TAB_ID}>All</button> : null}
    {networks.map(({ chainId, name, iconUrl }) => <button key={chainId} role="tab" data-chain-id={chainId}><img src={iconUrl} alt="" width={16} height={16} />{name}</button>)}
    {showNetworkSelectorTrigger ? <button type="button" title="Browse All Networks" onClick={onOpenNetworkSelector}>◎</button> : null}
  </div>;
});

export function TabPanelWrapper({ children }: { children: React.ReactNode }) {
  return <div role="tabpanel">{children}</div>;
}

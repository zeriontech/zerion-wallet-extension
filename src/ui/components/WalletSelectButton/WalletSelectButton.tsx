import React from 'react';
import { useLocation } from 'react-router-dom';
import { WalletAvatar } from '../WalletAvatar';
import { UnstyledLink } from 'src/ui/ui-kit/UnstyledLink';

export function WalletSelectButton({ address, clearSearchParams, size = 24, borderRadius = 6, title = 'Change Wallet' }: {
  address: string; clearSearchParams?: readonly string[]; size?: number; borderRadius?: number; title?: string;
}) {
  const location = useLocation();
  const search = clearSearchParams?.map((key) => `clearSearchParams=${encodeURIComponent(key)}`).join('&');
  return <UnstyledLink to={search ? `/wallet-select?${search}` : '/wallet-select'} state={{ from: location.pathname + location.search }} title={title} style={{ display: 'flex' }}>
    <WalletAvatar active={false} address={address} size={size} borderRadius={borderRadius} />
  </UnstyledLink>;
}

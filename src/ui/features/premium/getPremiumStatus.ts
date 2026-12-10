import { useMemo } from 'react';
import { normalizeAddress } from 'src/shared/normalizeAddress';
import { useAllSignerOrHwAddresses } from 'src/ui/shared/requests/useAllExistingAddresses';
import { useWalletsMetaByChunks } from 'src/ui/shared/requests/useWalletsMetaByChunks';

type WalletMeta = {
  address: string;
  membership: { premium?: { plan: string } | null };
};

function hasPremium(meta: WalletMeta, address: string | undefined) {
  const membership = meta.membership.premium;
  return Boolean(
    membership &&
    (membership.plan !== 'Restricted' ||
      (address !== undefined && normalizeAddress(meta.address) === address)),
  );
}

function useStatus(addresses: string[], normalizedAddress?: string) {
  const walletsMetaQuery = useWalletsMetaByChunks({
    addresses,
    enabled: addresses.length > 0,
    suspense: false,
    useErrorBoundary: false,
    staleTime: 600_000,
  });
  const isPremium = useMemo(
    () =>
      ((walletsMetaQuery.data ?? []) as WalletMeta[]).some((meta) =>
        hasPremium(meta, normalizedAddress),
      ),
    [normalizedAddress, walletsMetaQuery.data],
  );
  return { isPremium, walletsMetaQuery };
}

export function usePremiumStatus({ address }: { address?: string }) {
  const addresses = useAllSignerOrHwAddresses() ?? [];
  return useStatus(addresses, address ? normalizeAddress(address) : undefined);
}

export function useSingleAddressPremiumStatus({ address }: { address: string }) {
  const normalized = normalizeAddress(address);
  return useStatus([normalized], normalized);
}

export function getProviderNameFromGroup(group: { walletContainer?: { provider?: string | null } }) { return group.walletContainer?.provider || 'Zerion Wallet'; }
export const getProviderForApiV4 = (provider: string) => provider;
export const getProviderForMetabase = (provider: string) => provider;
export const getProviderForMixpanel = getProviderForMetabase;

import { useQuery } from '@tanstack/react-query';
import { ZerionAPI } from '../zerion-api.client';
import type { OnrampEcosystem } from '../types/DepositFlow';

export const useDepositSuggestedTokens = (
  params: { ecosystem?: OnrampEcosystem; query?: string },
  options: { enabled?: boolean } = {},
) =>
  useQuery({
    queryKey: ['depositSuggestedTokens', params],
    queryFn: () => ZerionAPI.depositGetSuggestedTokens(params),
    ...options,
  });
export const useDepositSupportedCountries = () =>
  useQuery({
    queryKey: ['depositSupportedCountries'],
    queryFn: () => ZerionAPI.depositGetSupportedCountries(),
  });
export const useDetectedCountry = ({ enabled }: { enabled: boolean }) =>
  useQuery({
    queryKey: ['depositDetectedCountry'],
    queryFn: () => ZerionAPI.geoGetCountry(),
    enabled,
  });
export const useDepositQuotes = (
  params: Parameters<typeof ZerionAPI.depositGetQuotes>[0],
  options: { enabled?: boolean } = {},
) =>
  useQuery({
    queryKey: ['depositQuotes', params],
    queryFn: () => ZerionAPI.depositGetQuotes(params),
    ...options,
  });

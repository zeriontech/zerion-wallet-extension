import { useCallback, useMemo } from 'react';
import { toFiatCurrencyCode } from 'src/modules/currency/currencies';
import { useCurrency } from 'src/modules/currency/useCurrency';
import { useDepositSuggestedTokens, useDepositSupportedCountries, useDetectedCountry } from 'src/modules/zerion-api/hooks/useDeposit';
import { useSearchParamsObj } from 'src/ui/shared/forms/useSearchParamsObj';
import { getOnrampEcosystem } from './ecosystem';
import type { DepositFormState } from './types';

export function useDepositFormState({ address }: { address: string }) {
  const [values, setValues] = useSearchParamsObj<DepositFormState>();
  const { currency } = useCurrency();
  const countriesQuery = useDepositSupportedCountries();
  const countryQuery = useDetectedCountry({ enabled: !values.countryId });
  const assetsQuery = useDepositSuggestedTokens({ ecosystem: address ? getOnrampEcosystem(address) : undefined }, { enabled: Boolean(address) });
  const featured = assetsQuery.data?.data.featuredAssets[0];
  const formState = useMemo(() => ({
    currency: toFiatCurrencyCode(currency),
    outputFungibleId: featured?.asset.id,
    outputChain: featured?.chain.id,
    countryId: countryQuery.data?.data.countryCode,
    ...values,
  }), [currency, featured, countryQuery.data, values]);
  const handleChange = useCallback(<K extends keyof DepositFormState>(key: K, value: DepositFormState[K]) => setValues((state) => ({ ...state, [key]: value })), [setValues]);
  const countries = countriesQuery.data?.data.countries ?? null;
  const supportedCountry = countries?.find(({ id }) => id === formState.countryId) ?? null;
  return {
    formState,
    handleChange,
    setCountryId: (countryId: string) => handleChange('countryId', countryId),
    countries,
    countryIsSupported: Boolean(supportedCountry),
    supportedCountry,
    isLoading: assetsQuery.isLoading || countriesQuery.isLoading || countryQuery.isLoading,
  };
}

import type { ClientOptions } from '../shared';
import { ZerionHttpClient } from '../shared';
import type { ZerionApiContext } from '../zerion-api-bare';
import type {
  DepositQuote,
  OnrampAsset,
  OnrampCountry,
  OnrampEcosystem,
} from '../types/DepositFlow';

const query = (params: Record<string, string | boolean | undefined>) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined) search.set(key, String(value));
  });
  return search;
};

export function depositSuggestedTokens(
  this: ZerionApiContext,
  params: { ecosystem?: OnrampEcosystem; query?: string },
  options?: ClientOptions,
) {
  return ZerionHttpClient.get<{ data: { featuredAssets: OnrampAsset[]; assets: OnrampAsset[] } }>(
    { endpoint: `deposit/suggested-tokens/v1?${query(params)}`, ...options },
    this.getKyOptions(),
  );
}
export function depositSupportedCountries(this: ZerionApiContext, options?: ClientOptions) {
  return ZerionHttpClient.get<{ data: { countries: OnrampCountry[] } }>(
    { endpoint: 'deposit/supported-countries/v1', ...options },
    this.getKyOptions(),
  );
}
export function depositDetectedCountry(this: ZerionApiContext, options?: ClientOptions) {
  return ZerionHttpClient.get<{ data: { countryCode: string } }>(
    { endpoint: 'geo/country/v1', ...options },
    this.getKyOptions(),
  );
}
export async function depositQuotes(
  this: ZerionApiContext,
  params: {
    address: string;
    countryId: string;
    currency: string;
    assetId: string;
    chainId: string;
    fiatAmount: string;
    supportsApplePay: boolean;
  },
  options?: ClientOptions,
) {
  return ZerionHttpClient.get<{ data: { quotes: DepositQuote[] } }>(
    {
      endpoint: `deposit/quotes/v1?${query(params)}`,
      headers: { 'Zerion-Wallet-Provider': await this.getAddressProviderHeader(params.address) },
      ...options,
    },
    this.getKyOptions(),
  );
}
export async function depositGetPaymentLink(
  this: ZerionApiContext,
  params: Record<string, string>,
  options?: ClientOptions,
) {
  return ZerionHttpClient.post<{ data: { url: string } }>(
    {
      endpoint: 'deposit/get-payment-link/v1',
      body: JSON.stringify(params),
      headers: { 'Zerion-Wallet-Provider': await this.getAddressProviderHeader(params.address) },
      ...options,
    },
    this.getKyOptions(),
  );
}

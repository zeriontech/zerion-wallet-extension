import React from 'react';
import type { DepositQuote, OnrampCountry } from 'src/modules/zerion-api/types/DepositFlow';
import { CountryFlag, getCountryName } from '../shared/country';

export function DepositSettingsDialog({ open, onClose, countries, countryId, onCountryChange, quotes, selectedQuote, onProviderChange, selectedPaymentMethodId, onPaymentMethodChange }: {
  open: boolean;
  onClose: () => void;
  countries: OnrampCountry[] | null;
  countryId: string | undefined;
  onCountryChange: (countryId: string) => void;
  quotes: DepositQuote[] | null;
  selectedQuote: DepositQuote | null;
  onProviderChange: (providerId: string) => void;
  selectedPaymentMethodId: string | undefined;
  onPaymentMethodChange: (paymentMethodId: string) => void;
}) {
  if (!open) return null;
  return <div role="dialog" aria-label="Change Provider"><button aria-label="Close" onClick={onClose}>Close</button>
    <label>Country <select value={countryId ?? ''} onChange={(event) => onCountryChange(event.currentTarget.value)}><option value="">Select Country</option>{countryId && !countries?.some(({ id }) => id === countryId) ? <option value={countryId}>{getCountryName(countryId)}</option> : null}{countries?.map((country) => <option key={country.id} value={country.id}>{country.name}</option>)}</select></label>
    {countryId ? <CountryFlag code={countryId} /> : null}
    {quotes?.length ? <label>Provider <select value={selectedQuote?.provider.id ?? ''} onChange={(event) => onProviderChange(event.currentTarget.value)}>{quotes.map(({ provider }) => <option key={provider.id} value={provider.id}>{provider.name}</option>)}</select></label> : null}
    {selectedQuote?.supportedPaymentMethods.map((method) => <button key={method.id} aria-pressed={method.id === selectedPaymentMethodId} onClick={() => onPaymentMethodChange(method.id)}>{method.name}</button>)}
  </div>;
}

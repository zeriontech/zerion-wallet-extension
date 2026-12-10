import React from 'react';
import type { OnrampCountry } from 'src/modules/zerion-api/types/DepositFlow';
import { CountryFlag } from '../shared/country';

export function CountrySelectDialog({ open, onClose, countries, value, onSelect }: {
  open: boolean;
  onClose: () => void;
  countries: OnrampCountry[];
  value: string | undefined;
  onSelect: (countryId: string) => void;
}) {
  if (!open) return null;
  return <div role="dialog" aria-label="Country"><p>Pick the country where your card was issued or your bank account is held.</p>{countries.map((country) => <button key={country.id} aria-pressed={country.id === value} onClick={() => { onSelect(country.id); onClose(); }}><CountryFlag code={country.id} />{country.name}</button>)}</div>;
}

import React from 'react';
import type { Fungible } from 'src/modules/zerion-api/types/Fungible';
import { formatCurrencyValue } from 'src/shared/units/formatCurrencyValue/formatCurrencyValue';
import { formatTokenValue } from 'src/shared/units/formatTokenValue';

export function TokenRow({ fungible, chainIconUrl, chainName, fiatValue, tokenQuantity, currency, onSelect }: {
  fungible: Fungible; chainId: string; chainIconUrl: string; chainName: string;
  fiatValue: number | null; tokenQuantity: string | null; currency: string; onSelect: () => void;
}) {
  return <button type="button" role="option" onClick={onSelect}>
    <img src={fungible.iconUrl ?? ''} alt="" width={44} height={44} />
    <img src={chainIconUrl} alt={chainName} width={16} height={16} />
    <span>{fungible.name}</span>
    <span>{fiatValue != null && fiatValue > 0 ? formatCurrencyValue(fiatValue, 'en', currency) : ''}</span>
    <span>{tokenQuantity && tokenQuantity !== '0' ? `${formatTokenValue(tokenQuantity)} ${fungible.symbol}` : ''}</span>
  </button>;
}

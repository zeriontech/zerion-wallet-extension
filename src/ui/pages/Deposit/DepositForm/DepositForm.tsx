import React, { useState } from 'react';
import { useAddressParams } from 'src/ui/shared/user-address/useAddressParams';
import { useDepositQuotes } from 'src/modules/zerion-api/hooks/useDepositQuotes';
import { useApplePaySupported } from '../shared/useApplePaySupported';
import { useDepositFormState } from '../shared/useDepositFormState';
import { useDepositHandoff } from '../shared/useDepositHandoff';
import { DepositSubtitle } from '../shared/DepositSubtitle';
import { DepositFormSkeleton } from './DepositFormSkeleton';

export function DepositForm() {
  const { singleAddress: address } = useAddressParams();
  const { formState, handleChange, isLoading, countryIsSupported } = useDepositFormState({ address });
  const applePay = useApplePaySupported();
  const [providerId, setProviderId] = useState<string>();
  const handoff = useDepositHandoff({ address, formState });
  const quotes = useDepositQuotes({
    address, countryId: formState.countryId ?? '', currency: formState.currency ?? '', assetId: formState.outputFungibleId ?? '',
    chainId: formState.outputChain ?? '', fiatAmount: formState.fiatValue ?? '', supportsApplePay: applePay.data === true,
  }, { enabled: Boolean(formState.fiatValue && countryIsSupported) });
  if (isLoading) return <DepositFormSkeleton address={address} />;
  const available = quotes.data?.data.quotes ?? [];
  const selected = available.find(({ provider }) => provider.id === providerId) ?? available[0];
  const paymentMethod = selected?.supportedPaymentMethods[0];
  return <main><h1>Buy Crypto</h1><DepositSubtitle />
    <label>Pay <input inputMode="decimal" value={formState.fiatValue ?? ''} onChange={(event) => handleChange('fiatValue', event.currentTarget.value)} /></label>
    <label>Currency <input value={formState.currency ?? ''} onChange={(event) => handleChange('currency', event.currentTarget.value.toLowerCase())} /></label>
    {!countryIsSupported ? <p role="alert">On-ramp is not available in this country.</p> : null}
    {available.length ? <label>Provider <select value={selected?.provider.id} onChange={(event) => setProviderId(event.currentTarget.value)}>{available.map(({ provider }) => <option key={provider.id} value={provider.id}>{provider.name}</option>)}</select></label> : null}
    <button disabled={!selected || !paymentMethod || handoff.isLoading} onClick={() => selected && paymentMethod && handoff.mutate({ quote: selected, paymentMethodId: paymentMethod.id })}>Continue{selected ? ` with ${selected.provider.name}` : ''}</button>
  </main>;
}

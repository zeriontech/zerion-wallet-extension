import { useMutation } from '@tanstack/react-query';
import { invariant } from 'src/shared/invariant';
import type { DepositQuote } from 'src/modules/zerion-api/types/DepositFlow';
import { ZerionAPI } from 'src/modules/zerion-api/zerion-api.client';
import { openUrl } from 'src/ui/shared/openUrl';
import type { DepositFormState } from './types';

export function useDepositHandoff({ address, formState }: { address: string; formState: DepositFormState }) {
  return useMutation({ mutationFn: async ({ quote, paymentMethodId }: { quote: DepositQuote; paymentMethodId: string }) => {
    const { outputFungibleId, outputChain, currency, fiatValue, countryId } = formState;
    invariant(outputFungibleId, 'outputFungibleId is required');
    invariant(outputChain, 'outputChain is required');
    invariant(currency, 'currency is required');
    invariant(fiatValue, 'fiatValue is required');
    invariant(countryId, 'countryId is required');
    const response = await ZerionAPI.depositGetPaymentLink({
      address, assetId: outputFungibleId, chainId: outputChain, countryId, currency,
      fiatAmount: fiatValue, providerId: quote.provider.id, paymentMethodId,
      referrerDomain: 'https://app.zerion.io', redirectUrl: `https://app.zerion.io/${address}/overview`,
    });
    await openUrl(new URL(response.data.url));
    return response.data.url;
  } });
}

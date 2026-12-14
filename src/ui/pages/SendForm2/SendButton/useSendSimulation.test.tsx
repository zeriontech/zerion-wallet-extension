import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useSendSimulation } from './useSendSimulation';

vi.mock('src/modules/currency/useCurrency', () => ({ useCurrency: () => ({ currency: 'usd' }) }));
vi.mock('src/ui/shared/requests/uiInterpretTransaction', () => ({
  interpretTxBasedOnEligibility: async () => null,
}));

test.each([true, false])(
  'Send simulation completes only while mounted (mounted = %s)',
  async (mounted) => {
    const client = new QueryClient();
    const completed = vi.fn();
    const transaction = { evm: { chainId: 1 } };
    let fire!: () => void;
    let unsubscribe!: () => void;
    // Server rendering skips subscriptions. Attach the real React Query observer here.
    client.getMutationCache().subscribe((event) => {
      if (event.type === 'observerAdded') {
        unsubscribe = event.observer.subscribe(() => {});
      }
    });

    function Probe() {
      fire = useSendSimulation({
        address: '0x0000000000000000000000000000000000000001',
        transaction,
        simulated: false,
        onSimulationCompleted: completed,
        onSign: vi.fn(),
      }).fire;
      return null;
    }

    renderToStaticMarkup(
      <QueryClientProvider client={client}>
        <Probe />
      </QueryClientProvider>,
    );
    fire();
    if (!mounted) unsubscribe();
    await vi.waitFor(() => expect(client.isMutating()).toBe(0));
    if (mounted) {
      expect(completed).toHaveBeenCalledExactlyOnceWith(null, transaction);
      unsubscribe();
    } else {
      expect(completed).not.toHaveBeenCalled();
    }
  },
);

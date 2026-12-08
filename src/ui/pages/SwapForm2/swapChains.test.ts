import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import { Networks } from 'src/modules/networks/Networks';
import { networksFallbackInfo } from 'src/modules/networks/networks-fallback';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';
import { makePosition } from 'src/ui/features/confidential-balances/confidentialUnderlying.fixtures';
import {
  dropUnsupportedSwapChains,
  filterSwapPositions,
  getPreferredInputChain,
  isSwapChainSupported,
} from './swapChains';

const ethereum = networksFallbackInfo.find((network) => network.id === 'ethereum')!;

function network(id: string, flags: Partial<NetworkInfo['flags']> = {}): NetworkInfo {
  return {
    ...ethereum,
    id,
    name: id,
    flags: { ...ethereum.flags, ...flags },
  };
}

const removedNetwork = network('zero', {
  supportsTrading: false,
  supportsBridging: false,
});

function createNetworks(networks: NetworkInfo[]) {
  return new Networks({ networks, ethereumChainConfigs: [], visitedChains: [] });
}

function position(chainId: string, value: number, fungibleId = 'eth'): FungiblePosition {
  const entry = makePosition({ chainId, fungibleId, address: null });
  return { ...entry, amount: { ...entry.amount, value } };
}

const ethereumOnly = createNetworks([ethereum]);
const withRemovedNetwork = createNetworks([ethereum, removedNetwork]);

describe('isSwapChainSupported', () => {
  test('requires the network to exist and support trading or bridging', () => {
    expect(isSwapChainSupported(ethereumOnly, 'ethereum')).toBe(true);
    expect(isSwapChainSupported(ethereumOnly, 'zero')).toBe(false);
    expect(isSwapChainSupported(withRemovedNetwork, 'zero')).toBe(false);
    expect(isSwapChainSupported(ethereumOnly, null)).toBe(false);
  });

  test('a bridge-only network is supported', () => {
    const bridgeOnly = network('bridge-only', { supportsTrading: false, supportsBridging: true });
    expect(isSwapChainSupported(createNetworks([bridgeOnly]), 'bridge-only')).toBe(true);
  });
});

test('positions on a removed network are not offered as swap defaults', () => {
  const positions = [position('zero', 1_000_000, 'dna'), position('ethereum', 10, 'eth')];
  expect(filterSwapPositions(positions, ethereumOnly).map((p) => p.chain.id)).toEqual(['ethereum']);
  // The removed chain holds most of the value; the supported position must win.
  expect(
    getPreferredInputChain({
      address: '0xc3A6672F5c9Ef31E5a086B1C80Ba1Ac73F95Cbb1',
      positions,
      networks: ethereumOnly,
      inputChainId: 'zero',
    }),
  ).toBe('ethereum');
});

test('a supported chain is still preferred when it has a balance', () => {
  const positions = [position('ethereum', 10), position('base', 1)];
  const networks = createNetworks([ethereum, network('base')]);
  expect(
    getPreferredInputChain({
      address: '0xc3A6672F5c9Ef31E5a086B1C80Ba1Ac73F95Cbb1',
      positions,
      networks,
      inputChainId: 'base',
    }),
  ).toBe('base');
});

describe('dropUnsupportedSwapChains', () => {
  test('returns the same object when every chain is supported', () => {
    const state = { inputChain: 'ethereum', inputFungibleId: 'eth', outputChain: 'ethereum' };
    expect(dropUnsupportedSwapChains(state, ethereumOnly)).toBe(state);
  });

  test('drops a removed input chain so defaults can be pinned', () => {
    const state = {
      inputChain: 'zero',
      inputFungibleId: 'dna',
      inputAmount: '100',
      inputAmountIsMax: 'true' as const,
      outputChain: 'ethereum',
      outputFungibleId: 'usdc',
      gasPrice: '1',
    };
    expect(dropUnsupportedSwapChains(state, withRemovedNetwork)).toEqual({
      outputChain: 'ethereum',
      outputFungibleId: 'usdc',
      networkFeeSpeed: undefined,
      maxPriorityFee: undefined,
      maxFee: undefined,
      gasPrice: undefined,
      gasLimit: undefined,
    });
  });

  test('drops a removed output chain and its cross-ecosystem receiver', () => {
    const state = {
      inputChain: 'ethereum',
      inputFungibleId: 'eth',
      outputChain: 'zero',
      outputFungibleId: 'dna',
      to: '0x0000000000000000000000000000000000000001',
    };
    expect(dropUnsupportedSwapChains(state, withRemovedNetwork)).toEqual({
      inputChain: 'ethereum',
      inputFungibleId: 'eth',
      networkFeeSpeed: undefined,
      maxPriorityFee: undefined,
      maxFee: undefined,
      gasPrice: undefined,
      gasLimit: undefined,
    });
  });
});

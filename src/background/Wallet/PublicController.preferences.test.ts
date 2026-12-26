import { WalletNameFlag } from 'src/shared/types/WalletNameFlag';
import { PublicController } from './PublicController';
import type { Wallet } from './Wallet';

vi.mock('src/background/constants', () => import('src/background/constants.mock'));
vi.mock('src/modules/networks/networks-store.background', () => ({ getNetworksStore: vi.fn() }));
vi.mock('src/modules/phishing-defence/phishing-defence-service', () => ({
  phishingDefenceService: {},
}));

const PREFERENCES = {
  recognizableConnectButtons: true,
  providerInjection: { 'https://paused.example': { expires: null } },
  walletNameFlags: { 'https://other.example': [WalletNameFlag.isMetaMask] },
  hiddenFungibleIds: ['hidden-token'],
  analyticsEnabled: true,
};

function createController() {
  const wallet = { getGlobalPreferences: async () => PREFERENCES } as unknown as Wallet;
  return new PublicController(wallet, { notificationWindow: {} as never });
}

function askForNameFlags(callingOrigin: string | undefined, origin: string) {
  return createController().wallet_getWalletNameFlags({
    id: 1,
    context: { origin: callingOrigin },
    params: { origin },
  });
}

describe('what any website can read', () => {
  test('wallet_getGlobalPreferences returns only what the in-page script needs', async () => {
    const result = await createController().wallet_getGlobalPreferences({
      id: 1,
      context: { origin: 'https://site.example' },
    });
    expect(result).toEqual({ recognizableConnectButtons: true });
  });

  test('wallet_getWalletNameFlags answers for the calling site only', async () => {
    const flags = [WalletNameFlag.isMetaMask];
    expect(await askForNameFlags('https://other.example', 'https://other.example')).toEqual(flags);
    expect(await askForNameFlags('https://site.example', 'https://other.example')).toBe('no-value');
    expect(await askForNameFlags(undefined, 'https://other.example')).toBe('no-value');
  });
});

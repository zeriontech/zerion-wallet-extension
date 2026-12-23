import type { State } from 'src/background/Wallet/GlobalPreferences';

export { State as GlobalPreferences } from 'src/background/Wallet/GlobalPreferences';

/** What `wallet_getGlobalPreferences` tells any website. Nothing here may describe the user. */
export type WebsiteReadablePreferences = Pick<State, 'recognizableConnectButtons'>;

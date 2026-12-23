import { BrowserStorage } from 'src/background/webapis/storage';

const KEY = 'hideBalancesMirror';

/**
 * Hide Balances lives in the UI's localStorage, which the background can't
 * read. The UI keeps this copy up to date for what the background shows on
 * websites.
 */
export async function mirrorHideBalances(hideBalances: boolean) {
  await BrowserStorage.set(KEY, hideBalances);
}

/** Amounts stay hidden until the UI has said that they may be shown */
export async function shouldHideBalances(): Promise<boolean> {
  return (await BrowserStorage.get<boolean>(KEY)) !== false;
}

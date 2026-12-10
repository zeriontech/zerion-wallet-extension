import { Store } from '../store/store';
export const browserState = new Store({
  activeTabId: null as number | null,
  activeWindowId: null as number | null,
});

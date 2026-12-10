import { Store } from '../store/store';
class RuntimeStore extends Store<{ connected: boolean; startupEvent: number | null; installedEvent: ({ reason: string; previousVersion?: string; timestamp: number }) | null }> {
  handleStartupEvent() { this.setState((state) => ({ ...state, startupEvent: Date.now() })); }
  handleInstalledEvent({ reason, previousVersion }: { reason: string; previousVersion?: string }) { this.setState((state) => ({ ...state, installedEvent: { reason, previousVersion, timestamp: Date.now() } })); }
}
export const runtimeStore = new RuntimeStore({ connected: true, startupEvent: null, installedEvent: null });

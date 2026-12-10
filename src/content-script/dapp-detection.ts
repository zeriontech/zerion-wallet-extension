type Provider = { isMetaMask?: boolean; isZerion?: boolean; isRabby?: boolean; request(args: { method: string; params?: unknown[] }): Promise<unknown> };
const state = { dappDetected: false, dappIsZerionAware: false };
const listeners: ((state: typeof state) => void)[] = [];
const notify = () => listeners.forEach((listener) => listener(state));
export function onChange(listener: (state: typeof state) => void) { listeners.push(listener); if (state.dappDetected) listener(state); }
export async function initialize(provider: Provider) { Object.defineProperty(provider, 'isZerion', { get() { state.dappIsZerionAware = true; notify(); return provider.isMetaMask ? undefined : true; } }); if (await provider.request({ method: 'wallet_isKnownDapp' })) { state.dappDetected = true; notify(); } }
let possible = true;
export function handleForeignProvider(provider: Provider) { if (provider.isRabby) possible = false; }
export function onBeforeAssignToWindow(provider?: Provider) { if (provider) handleForeignProvider(provider); }
let accessed = false;
export function onAccessThroughWindow() { if (!accessed && possible) { state.dappDetected = true; notify(); } accessed = true; }
let registered = false;
export function registerEip6963SupportOnce(provider: Provider) { if (!registered) provider.request({ method: 'wallet_registerEip6963Support', params: [{ origin: location.origin }] }); registered = true; }

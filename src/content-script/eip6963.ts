type Provider = object;
const info = { uuid: crypto.randomUUID(), name: 'Zerion', icon: '', rdns: 'io.zerion.wallet' };
export function initializeEIP6963(
  provider: Provider,
  options?: { onRequestProvider?: () => void; onAccessProvider?: () => void },
) {
  const detail = {
    info,
    get provider() {
      options?.onAccessProvider?.();
      return provider;
    },
  };
  const announce = () =>
    window.dispatchEvent(
      new CustomEvent('eip6963:announceProvider', { detail: Object.freeze(detail) }),
    );
  announce();
  window.addEventListener('eip6963:requestProvider', () => {
    announce();
    options?.onRequestProvider?.();
  });
}

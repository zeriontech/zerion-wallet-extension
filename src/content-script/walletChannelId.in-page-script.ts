import { invariant } from '../shared/invariant';
export function popWalletChannelId() {
  const script = document.getElementById('zerion-extension-channel');
  const id = script?.dataset.walletChannelId;
  invariant(id, 'read: walletChannelId missing from script tag');
  script?.remove();
  return id;
}

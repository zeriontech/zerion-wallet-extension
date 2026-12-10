import { nanoid } from 'nanoid';
import { invariant } from '../shared/invariant';
export function setChannelIdInDom() {
  let script = document.getElementById('zerion-extension-channel');
  if (!script) {
    script = document.createElement('script');
    script.id = 'zerion-extension-channel';
    script.dataset.walletChannelId = nanoid();
    script.dataset.walletExtension = 'true';
    (document.head || document.documentElement).append(script);
  }
  invariant(script.dataset.walletChannelId, 'set: walletChannelId missing from script tag');
  return script.dataset.walletChannelId;
}

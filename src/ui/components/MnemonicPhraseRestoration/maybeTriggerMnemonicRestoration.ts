import { emitter } from 'src/ui/shared/events';
import { isMnemonicRestorationError } from './isMnemonicRestorationError';

export function maybeTriggerMnemonicRestoration(error: unknown): void {
  if (isMnemonicRestorationError(error)) emitter.emit('mnemonicRestorationNeeded');
}

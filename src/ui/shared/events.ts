import { createNanoEvents } from 'nanoevents';
import { getError } from 'src/shared/errors/getError';

export const emitter = createNanoEvents<Record<string, (...args: any[]) => void>>();
emitter.on('mutationError', (error: unknown, _variables: unknown, context: unknown) => {
  if (context === 'sendTransaction' || context === '_signTypedData' || context === 'signMessage') emitter.emit('signingError', context, getError(error).message);
});

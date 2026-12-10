import { getError } from 'src/shared/errors/getErrorBase';

export const isMnemonicRestorationError = (error: unknown) => getError(error).name === 'OperationError';

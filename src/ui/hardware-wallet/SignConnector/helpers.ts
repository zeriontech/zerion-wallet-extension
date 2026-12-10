import type { TransportIdentifier } from '@zeriontech/hardware-wallet-connection';
import type { TypedData } from 'src/modules/ethereum/message-signing/TypedData';
import type { StringBase64 } from 'src/shared/types/StringBase64';
import { invariant } from 'src/shared/invariant';

interface PersonalSignParams {
  derivationPath: string;
  message: string;
}
interface SignTypedData_v4Params {
  derivationPath: string;
  typedData: string | TypedData;
}
interface SignTransactionParams {
  derivationPath: string;
  transaction: object;
  transport: TransportIdentifier;
}
interface SignSolanaTransactionParams {
  derivationPath: string;
  transaction: StringBase64;
}

const object = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

export function assertPersonalSignParams(value: unknown): asserts value is PersonalSignParams {
  invariant(
    object(value) && typeof value.derivationPath === 'string' && typeof value.message === 'string',
    'Invalid Payload',
  );
}
export function assertSignTypedData_v4Params(
  value: unknown,
): asserts value is SignTypedData_v4Params {
  invariant(
    object(value) &&
      typeof value.derivationPath === 'string' &&
      (typeof value.typedData === 'string' || object(value.typedData)),
    'Invalid Payload',
  );
}
export function assertSignTransactionParams(
  value: unknown,
): asserts value is SignTransactionParams {
  invariant(
    object(value) && typeof value.derivationPath === 'string' && object(value.transaction),
    'Invalid Payload',
  );
}
export function assertSignSolanaTransactionParams(
  value: unknown,
): asserts value is SignSolanaTransactionParams {
  invariant(
    object(value) &&
      typeof value.derivationPath === 'string' &&
      typeof value.transaction === 'string',
    'Invalid Payload',
  );
}

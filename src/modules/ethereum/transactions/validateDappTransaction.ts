import { InvalidParams } from 'src/shared/errors/errors';
import { isObj } from 'src/shared/isObj';
import { parseTransactionType } from './transactionType';

/** Fields that carry ZKsync EIP-712 metadata. Only the wallet itself may set them. */
const WALLET_ONLY_FIELDS = ['customData', 'paymasterParams'] as const;

/**
 * The only fields a site may set. Everything else is dropped, so that the
 * approval window and the simulation never receive a field the signer ignores.
 * Call data may also arrive as `input`; it is folded into `data` below.
 */
const SITE_FIELDS = [
  'from',
  'to',
  'nonce',
  'data',
  'value',
  'chainId',
  'type',
  'accessList',
  'authorizationList',
  'gas',
  'gasLimit',
  'gasPrice',
  'maxFeePerGas',
  'maxPriorityFeePerGas',
] as const;

/**
 * `data` and `input` are two names for the same call data. The signer reads
 * only `data`, so a request is accepted only when both names agree.
 */
function getCallData(transaction: Record<string, unknown>) {
  const { data, input } = transaction;
  if (input == null) {
    return data;
  }
  if (data == null) {
    return input;
  }
  if (String(data).toLowerCase() !== String(input).toLowerCase()) {
    throw new InvalidParams('Transaction fields "data" and "input" must be equal');
  }
  return data;
}

const HEX_ADDRESS = /^0x[0-9a-fA-F]{40}$/;

/**
 * The recipient must be a plain address. A name (ENS) would be looked up by
 * the signer only at signing time, after the request was shown and simulated,
 * so the signed recipient could differ from the reviewed one.
 * A missing recipient is a contract deployment.
 */
function assertRecipient(to: unknown) {
  if (to == null) {
    return;
  }
  if (typeof to !== 'string' || !HEX_ADDRESS.test(to)) {
    throw new InvalidParams('Transaction field "to" must be a hex address');
  }
}

/** Legacy, EIP-2930, EIP-1559 and EIP-7702 transactions */
const ALLOWED_TYPES = new Set([0, 1, 2, 4]);

function getDappTransactionType(value: unknown) {
  let type: number;
  try {
    type = parseTransactionType(value);
  } catch {
    throw new InvalidParams('Invalid transaction type');
  }
  if (!ALLOWED_TYPES.has(type)) {
    throw new InvalidParams(`Transaction type ${type} is not supported`);
  }
  return type;
}

/**
 * Checks a transaction received from a site before anything is shown or
 * simulated and returns only the fields the signer uses, with a canonical
 * `type` and a single `data`, so that the approval window, the simulation and
 * the signer all work with the same transaction.
 */
export function validateDappTransaction<T>(transaction: T): T {
  if (!isObj(transaction)) {
    return transaction;
  }
  for (const field of WALLET_ONLY_FIELDS) {
    if (transaction[field] != null) {
      throw new InvalidParams(`Transaction field "${field}" is not supported`);
    }
  }
  const result: Record<string, unknown> = {};
  for (const field of SITE_FIELDS) {
    if (field in transaction) {
      result[field] = transaction[field];
    }
  }
  assertRecipient(result.to);
  const data = getCallData(transaction);
  if (data != null || 'data' in transaction) {
    result.data = data;
  }
  if (result.type != null) {
    result.type = getDappTransactionType(result.type);
  }
  return result as T;
}

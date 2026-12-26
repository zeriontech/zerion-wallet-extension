const CLEAN_INTEGER = /^(?:0x[0-9a-fA-F]+|[0-9]+)$/;

/**
 * Reads an EIP-2718 transaction type without coercion. `parseInt` and `Number`
 * disagree on values like " 2" or "2x", which lets one part of the app read a
 * different type than another; here such values throw.
 */
export function parseTransactionType(value: unknown): number {
  const type = typeof value === 'string' && CLEAN_INTEGER.test(value) ? Number(value) : value;
  if (typeof type !== 'number' || !Number.isSafeInteger(type) || type < 0) {
    throw new Error('Invalid transaction type');
  }
  return type;
}

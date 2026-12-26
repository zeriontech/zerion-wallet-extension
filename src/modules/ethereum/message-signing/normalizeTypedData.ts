import { ethers } from 'ethers';
import { InvalidParams } from 'src/shared/errors/errors';
import { isObj } from 'src/shared/isObj';
import type { TypedData } from './TypedData';
import { getSignedTypes } from './signedTypes';

const DOMAIN_FIELD_TYPES = new Map([
  ['name', 'string'],
  ['version', 'string'],
  ['chainId', 'uint256'],
  ['verifyingContract', 'address'],
  ['salt', 'bytes32'],
]);

const ARRAY_TYPE = /^(.*)\[(\d*)\]$/;
const INTEGER_TYPE = /^(u?)int(\d*)$/;
const BYTES_TYPE = /^bytes(\d*)$/;
const CLEAN_INTEGER = /^-?(?:0x[0-9a-fA-F]+|[0-9]+)$/;

function invalidValue(path: string, type: string) {
  return new InvalidParams(`Typed data field "${path}" is not a valid ${type}`);
}

function normalizeBool(value: unknown) {
  if (value === true || value === 'true' || value === 1) {
    return true;
  }
  if (value === false || value === 'false' || value === 0) {
    return false;
  }
  return null;
}

function toBigInt(value: string | number | bigint) {
  return typeof value === 'string' && value.startsWith('-')
    ? -BigInt(value.slice(1))
    : BigInt(value);
}

function normalizeInteger(value: unknown, { signed, bits }: { signed: boolean; bits: number }) {
  // Whitespace is what `BigInt` tolerates, so such payloads could be signed before
  const integer = typeof value === 'string' ? value.trim() : value;
  const isClean =
    typeof integer === 'bigint' ||
    (typeof integer === 'number' && Number.isSafeInteger(integer)) ||
    (typeof integer === 'string' && CLEAN_INTEGER.test(integer));
  if (!isClean) {
    return null;
  }
  const number = toBigInt(integer);
  const magnitude = 1n << BigInt(signed ? bits - 1 : bits);
  return number < magnitude && number >= (signed ? -magnitude : 0n) ? integer : null;
}

function normalizeAddress(value: unknown) {
  if (typeof value !== 'string' || !/^(0x)?[0-9a-fA-F]{40}$/.test(value)) {
    return null;
  }
  try {
    const address = ethers.getAddress(value); // throws for a wrong checksum
    return value.startsWith('0x') ? value : address;
  } catch {
    return null;
  }
}

/** Returns null for a value that does not match the type */
function normalizeAtom(type: string, value: unknown) {
  if (type === 'bool') {
    return normalizeBool(value);
  }
  if (type === 'address') {
    return normalizeAddress(value);
  }
  if (type === 'string') {
    return typeof value === 'string' ? value : null;
  }
  const integerType = type.match(INTEGER_TYPE);
  if (integerType) {
    const [, unsigned, bits] = integerType;
    return normalizeInteger(value, { signed: !unsigned, bits: Number(bits || 256) });
  }
  const bytesType = type.match(BYTES_TYPE);
  if (bytesType) {
    const length = bytesType[1] ? Number(bytesType[1]) : true;
    return ethers.isHexString(value, length) && value.length % 2 === 0 ? value : null;
  }
  return null;
}

/** Keeps the order of the payload, so that a well-formed payload does not change */
function normalizeValue(
  types: TypedData['types'],
  type: string,
  value: unknown,
  path: string,
): unknown {
  const arrayType = type.match(ARRAY_TYPE);
  if (arrayType) {
    const [, itemType, length] = arrayType;
    if (!Array.isArray(value) || (length && value.length !== Number(length))) {
      throw invalidValue(path, type);
    }
    return value.map((item, index) => normalizeValue(types, itemType, item, `${path}[${index}]`));
  }

  if (!Object.prototype.hasOwnProperty.call(types, type)) {
    const normalized = normalizeAtom(type, value);
    if (normalized === null) {
      throw invalidValue(path, type);
    }
    return normalized;
  }

  if (!isObj(value)) {
    throw invalidValue(path, type);
  }
  const fieldTypes = new Map(types[type].map((field) => [field.name, field.type]));
  for (const name of fieldTypes.keys()) {
    if (!Object.prototype.hasOwnProperty.call(value, name)) {
      throw new InvalidParams(`Typed data field "${path}.${name}" is missing`);
    }
  }
  return Object.fromEntries(
    Object.entries(value).flatMap(([name, item]) => {
      const fieldType = fieldTypes.get(name);
      return fieldType ? [[name, normalizeValue(types, fieldType, item, `${path}.${name}`)]] : [];
    }),
  );
}

function normalizeDomain(domain: TypedData['domain']): TypedData['domain'] {
  return Object.fromEntries(
    Object.entries(domain).map(([name, value]) => {
      const type = DOMAIN_FIELD_TYPES.get(name);
      if (!type) {
        throw new InvalidParams(`Typed data domain field "${name}" is not supported`);
      }
      return [name, value == null ? value : normalizeValue({}, type, value, `domain.${name}`)];
    }),
  );
}

/**
 * Makes the payload say exactly what its signature will cover.
 *
 * Encoders coerce: a `bool` is encoded by truthiness, so the text "false" is
 * signed as `true`, and values or types that are not part of the signed struct
 * are silently skipped. Here every value is brought to its declared type or
 * refused, everything that is not signed is dropped from the message, and
 * `primaryType` names the struct that is signed. The result is what must be
 * shown, checked and signed, on software and hardware wallets alike.
 */
export function normalizeTypedData(typedData: TypedData): TypedData {
  const signed = getSignedTypes(typedData);
  if (!signed) {
    throw new InvalidParams('Typed data does not define a single type to sign');
  }
  return {
    ...typedData,
    domain: normalizeDomain(typedData.domain),
    primaryType: signed.primaryType,
    message: normalizeValue(
      signed.types,
      signed.primaryType,
      typedData.message,
      'message',
    ) as TypedData['message'],
  };
}

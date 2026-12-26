const SIGNATURE_LENGTH = 64;
const KEY_LENGTH = 32;
/** Header, one account and a blockhash: no transaction message can be shorter */
const MIN_MESSAGE_LENGTH = 4 + KEY_LENGTH + KEY_LENGTH;
const VERSION_FLAG = 0x80;
/** Signer limit of the version 1 message format */
const V1_MAX_SIGNERS = 12;

class ByteReader {
  constructor(
    private bytes: Uint8Array,
    private offset = 0,
  ) {}

  get remaining() {
    return this.bytes.subarray(this.offset);
  }

  skip(length: number) {
    if (this.offset + length > this.bytes.length) {
      throw new RangeError('Unexpected end of data');
    }
    this.offset += length;
  }

  readByte() {
    const { offset } = this;
    this.skip(1);
    return this.bytes[offset];
  }

  /** Solana's "compact-u16" length prefix */
  readLength() {
    let value = 0;
    for (let shift = 0; shift <= 14; shift += 7) {
      const byte = this.readByte();
      value |= (byte & 0x7f) << shift;
      if ((byte & 0x80) === 0) {
        return value;
      }
    }
    throw new RangeError('Invalid length prefix');
  }

  skipBytesVector() {
    this.skip(this.readLength());
  }
}

/** Throws when the bytes end before the message does */
function readMessage(bytes: Uint8Array): boolean {
  const reader = new ByteReader(bytes);
  let requiredSignatures = reader.readByte();
  const version = requiredSignatures & VERSION_FLAG ? requiredSignatures & 0x7f : null;
  if (version !== null) {
    requiredSignatures = reader.readByte();
  }
  const readonlySigned = reader.readByte();
  const readonlyUnsigned = reader.readByte();
  if (requiredSignatures === 0 || readonlySigned >= requiredSignatures) {
    return false;
  }
  if (version === 1) {
    // This layout is not parsed here, so a plausible header is enough
    return requiredSignatures <= V1_MAX_SIGNERS;
  }
  if (version !== null && version !== 0) {
    return false;
  }

  const accountsCount = reader.readLength();
  if (requiredSignatures + readonlyUnsigned > accountsCount) {
    return false;
  }
  reader.skip(accountsCount * KEY_LENGTH);
  reader.skip(KEY_LENGTH); // recent blockhash

  const instructionsCount = reader.readLength();
  for (let i = 0; i < instructionsCount; i++) {
    reader.readByte(); // program id index
    reader.skipBytesVector(); // account indexes
    reader.skipBytesVector(); // data
  }
  if (version === 0) {
    const lookupsCount = reader.readLength();
    for (let i = 0; i < lookupsCount; i++) {
      reader.skip(KEY_LENGTH);
      reader.skipBytesVector(); // writable indexes
      reader.skipBytesVector(); // readonly indexes
    }
  }
  return true;
}

function isMessage(bytes: Uint8Array) {
  if (bytes.length < MIN_MESSAGE_LENGTH) {
    return false;
  }
  try {
    return readMessage(bytes);
  } catch {
    return false;
  }
}

function isTransaction(bytes: Uint8Array) {
  try {
    const reader = new ByteReader(bytes);
    reader.skip(reader.readLength() * SIGNATURE_LENGTH);
    return isMessage(reader.remaining);
  } catch {
    return false;
  }
}

/**
 * Whether the bytes are a Solana transaction, with or without its signatures.
 *
 * A transaction signature covers the serialized transaction message, so a
 * signature made over the same bytes as an off-chain "message" is a valid
 * signature for the transaction. Such bytes must go through the transaction
 * approval instead. The bytes are parsed here rather than with
 * `@solana/web3.js`, whose parsers skip checks and tolerate truncated input.
 * Trailing bytes are ignored on purpose.
 */
export function isSolanaTransactionPayload(bytes: Uint8Array): boolean {
  return isMessage(bytes) || isTransaction(bytes);
}

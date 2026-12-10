import bs58 from 'bs58';
export function isSolanaAddress(address: string) { try { return bs58.decode(address).length === 32; } catch { return false; } }
export function isSolanaPrivateKey(value: string) { try { return bs58.decode(value).length === 64; } catch { return false; } }
export function maybeNormalizeSolanaPrivateKey(value: string) { if (isSolanaPrivateKey(value)) return value; try { const bytes: unknown = JSON.parse(value); return Array.isArray(bytes) && bytes.length === 64 && bytes.every((byte) => Number.isInteger(byte) && byte >= 0 && byte <= 255) ? bs58.encode(bytes) : value; } catch { return value; } }

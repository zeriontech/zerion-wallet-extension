import { getSHA256HexDigest } from './getSHA256HexDigest';

export const sha256 = ({ password, salt }: { password: string; salt: string }) =>
  getSHA256HexDigest(`${salt}:${password}`);

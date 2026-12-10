import type { StringBase64 } from './StringBase64';
export type MultichainTransaction<E = Record<string, unknown>> = { evm: E; solana?: never } | { solana: StringBase64; evm?: never };

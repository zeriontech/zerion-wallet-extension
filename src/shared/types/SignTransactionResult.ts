import type { OneOf } from '../type-utils/OneOf';
export type SignTransactionResult = OneOf<{ evm: { serialized: string; from: string }; solana: { serialized: string; from: string; signature?: string } }>;

import { valueToHex } from '../../../../shared/units/valueToHex';
import type { IncomingTransaction } from '../../types/IncomingTransaction';
const fields = ['data','value','gas','gasLimit','gasPrice','maxPriorityFeePerGas','maxFeePerGas'] as const;
export function hexifyTxValues({ transaction, transformEmptyString = false }: { transaction: IncomingTransaction; transformEmptyString?: boolean }) { const result = { ...transaction }; for (const field of fields) if (result[field] != null) result[field] = valueToHex(result[field] as string | number, transformEmptyString); return result; }

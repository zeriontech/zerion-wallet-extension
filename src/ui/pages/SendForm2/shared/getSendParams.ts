import BigNumber from 'bignumber.js';
import type { Params } from 'src/modules/zerion-api/requests/transaction-get-send';
import type { FungiblePosition } from 'src/modules/zerion-api/requests/wallet-get-simple-positions';
import { getConfidentialUnderlyingFungibleId } from 'src/ui/features/confidential-balances/confidentialUnderlying';
import { isZeroAmount } from './amount';

function amountMatchesBalance(amount: string, position: FungiblePosition): boolean {
  if (isZeroAmount(amount)) return false;
  try {
    return new BigNumber(amount).eq(position.amount.quantity);
  } catch {
    return false;
  }
}

export function getSendParams({
  currency,
  chain,
  from,
  to,
  assetId,
  amount,
  isNftMode,
  position,
  data,
}: {
  currency: string;
  chain: string;
  from: string;
  to: string;
  assetId: string;
  amount: string | null;
  isNftMode: boolean;
  position: FungiblePosition | null;
  data: string | undefined;
}): Params {
  const confidential = getConfidentialUnderlyingFungibleId(
    chain,
    position?.fungible.implementations[chain]?.address,
  ) !== undefined;
  const max = Boolean(
    !isNftMode && !confidential && amount && position && amountMatchesBalance(amount, position),
  );
  return {
    currency,
    chain,
    from,
    to,
    assetId,
    amount: max ? undefined : (amount ?? undefined),
    max: max || undefined,
    data: confidential ? undefined : data,
  };
}

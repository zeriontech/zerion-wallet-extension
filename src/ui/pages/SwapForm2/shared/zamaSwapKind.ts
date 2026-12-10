import { getConfidentialUnderlyingFungibleId } from 'src/ui/features/confidential-balances/confidentialUnderlying';

export type ZamaSwapKind = 'deposit' | 'withdraw' | null;

export function getZamaSwapKind({ inputChain, inputFungibleId, inputAddress, outputChain, outputFungibleId, outputAddress }: {
  inputChain: string;
  inputFungibleId: string;
  inputAddress: string | null;
  outputChain: string;
  outputFungibleId: string;
  outputAddress: string | null;
}): ZamaSwapKind {
  if (inputChain !== outputChain) return null;
  if (getConfidentialUnderlyingFungibleId(inputChain, inputAddress) === outputFungibleId) return 'withdraw';
  return getConfidentialUnderlyingFungibleId(outputChain, outputAddress) === inputFungibleId ? 'deposit' : null;
}

export interface DepositFormState extends Record<string, string | undefined> {
  outputFungibleId?: string;
  outputChain?: string;
  currency?: string;
  fiatValue?: string;
  countryId?: string;
}

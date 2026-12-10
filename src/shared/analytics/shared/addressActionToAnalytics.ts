import { isTruthy } from '../../isTruthy';
export const toMaybeArr = <T>(items: (T | null | undefined)[] | null | undefined) => items?.length ? items.filter(isTruthy) : undefined;
const assetAddress = (transfer: any, chain: string | null) => {
  const implementations = transfer.fungible?.implementations;
  if (!implementations) return null;
  return (chain && implementations[chain]?.address) || Object.values(implementations).find((item: any) => item.address)?.address || null;
};
export function addressActionToAnalytics({ addressAction, quote, outputChain }: { addressAction: any; quote?: any; outputChain: string | null }) {
  if (!addressAction) return { action_type: 'Execute', asset_amount_sent: [], usd_amount_received: null, usd_amount_sent: null };
  const act = addressAction.acts?.[0];
  const outgoing = act?.content?.transfers?.filter((item: any) => item.direction === 'out');
  const incoming = act?.content?.transfers?.filter((item: any) => item.direction === 'in');
  const chain = act?.transaction?.chain?.id ?? null;
  const value = { action_type: addressAction.type.displayValue || 'Execute', usd_amount_sent: outgoing?.reduce((sum: number, item: any) => sum + (item.amount?.usdValue || 0), 0) ?? null, usd_amount_received: incoming?.reduce((sum: number, item: any) => sum + (item.amount?.usdValue || 0), 0) ?? null, asset_amount_sent: toMaybeArr(outgoing?.map((item: any) => item.amount?.quantity)), asset_amount_received: toMaybeArr(incoming?.map((item: any) => item.amount?.quantity)), asset_name_sent: toMaybeArr(outgoing?.map((item: any) => item.fungible?.name)), asset_name_received: toMaybeArr(incoming?.map((item: any) => item.fungible?.name)), asset_address_sent: toMaybeArr(outgoing?.map((item: any) => assetAddress(item, chain))), asset_address_received: toMaybeArr(incoming?.map((item: any) => assetAddress(item, outputChain ?? chain))) };
  return quote ? { ...value, zerion_fee_percentage: quote.protocolFee.percentage, zerion_fee_usd_amount: quote.protocolFee.amount.usdValue ?? undefined, network_fee: quote.networkFee?.amount?.usdValue ?? undefined, gas_price: Number(quote.transactionSwap?.evm?.gasPrice ?? quote.transactionApprove?.evm?.gasPrice) || undefined, output_chain: outputChain ?? undefined } : value;
}

import type { LocalAddressAction } from 'src/modules/ethereum/transactions/addressAction';

function normalizedIncludes(query: string, values: unknown[]) {
  return values.some((value) => typeof value === 'string' && value.toLowerCase().includes(query));
}

function matches(query: string, rawAction: LocalAddressAction) {
  const action = rawAction as any;
  if (normalizedIncludes(query, [action.type?.displayValue, action.type?.value])) return true;
  if (typeof action.status === 'string' && action.status.includes(query)) return true;
  if (action.label?.contract?.address.includes(query) || action.label?.wallet?.address.includes(query)) return true;
  for (const transfer of action.content?.transfers ?? []) {
    if (normalizedIncludes(query, [transfer.fungible?.name, transfer.fungible?.symbol, transfer.fungible?.id,
      transfer.nft?.metadata?.name, transfer.nft?.contractAddress, transfer.nft?.tokenId])) return true;
  }
  for (const approval of action.content?.approvals ?? []) {
    if (normalizedIncludes(query, [approval.fungible?.name, approval.fungible?.symbol, approval.fungible?.id,
      approval.nft?.metadata?.name, approval.nft?.contractAddress, approval.nft?.tokenId,
      approval.collection?.name, approval.collection?.id])) return true;
  }
  return false;
}

export function isMatchForAllWords(query: string, action: LocalAddressAction, extraTerms?: string[]) {
  return query.trim().split(/\s+/).every((word) => {
    return matches(word, action) || Boolean(extraTerms?.some((term) => term.toLowerCase().includes(word)));
  });
}

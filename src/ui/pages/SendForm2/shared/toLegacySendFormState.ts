import type { SendFormState2 } from '../types';
import type { SendFormState } from './SendFormState';

export function toLegacySendFormState(
  state: SendFormState2,
  resolvedInputAmount: string | null,
): SendFormState {
  return {
    type: state.nftId ? 'nft' : 'token',
    to: state.to,
    tokenChain: state.inputChain,
    tokenAssetCode: state.inputFungibleId,
    tokenValue: resolvedInputAmount ?? undefined,
    nftId: state.nftId,
    nftAmount: state.nftAmount ?? '',
    data: state.data,
    gasLimit: state.gasLimit,
    networkFeeSpeed: state.networkFeeSpeed,
    maxFee: state.maxFee,
    maxPriorityFee: state.maxPriorityFee,
    gasPrice: state.gasPrice,
    nonce: state.nonce,
  };
}

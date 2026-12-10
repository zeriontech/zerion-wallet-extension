import { nanoid } from 'nanoid';
import { ZERO_HASH, type LocalAddressAction } from 'src/modules/ethereum/transactions/addressAction';
import type { ActionChain, PendingAction } from 'src/modules/zerion-api/requests/wallet-get-actions';
import type { MultichainTransaction } from 'src/shared/types/MultichainTransaction';

export function createLocalActionFromPendingAction({ item, transaction, chain }: {
  item: PendingAction;
  transaction: MultichainTransaction;
  chain: ActionChain;
}): LocalAddressAction {
  const pendingTx = (txChain: ActionChain) => ({ chain: txChain, hash: null, explorerUrl: null });
  const evm = transaction.evm;
  return {
    id: nanoid(), address: item.address, timestamp: Date.now(), status: 'pending',
    type: item.type, label: item.label, fee: item.fee, refund: item.refund, content: item.content,
    transaction: pendingTx(item.transaction?.chain ?? chain),
    acts: item.acts.map((act) => ({
      type: act.type, label: act.label, content: act.content, rate: act.rate, status: 'pending',
      transaction: pendingTx(act.transaction.chain),
    })),
    local: true,
    rawTransaction: evm
      ? { chain: chain.id, hash: ZERO_HASH, nonce: -1, from: evm.from ?? null, data: evm.data == null ? null : String(evm.data), value: evm.value ?? undefined }
      : { chain: chain.id, hash: ZERO_HASH, nonce: -1, from: item.address },
  };
}

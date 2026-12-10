import BigNumber from 'bignumber.js';
import {
  ComputeBudgetProgram,
  Connection,
  PublicKey,
  SystemProgram,
  Transaction,
  type TransactionInstruction,
} from '@solana/web3.js';
import type { AddressPosition } from 'src/defi-sdk.types';
import { createChain } from 'src/modules/networks/Chain';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import { Networks } from 'src/modules/networks/Networks';
import { getAddress } from 'src/modules/networks/asset';
import {
  createAssociatedTokenAccountInstruction,
  createTransferInstruction,
  getAssociatedTokenAddress,
  getMintDecimals,
} from 'src/modules/solana/splToken';
import { invariant } from 'src/shared/invariant';
import { commonToBase } from 'src/shared/units/convert';
import type { EmptyAddressPosition } from './EmptyAddressPosition';
import type { SendFormState } from './SendFormState';

export async function buildSolanaTransfer(
  from: string,
  formState: SendFormState,
  position: AddressPosition | EmptyAddressPosition,
  network: NetworkInfo,
): Promise<{ tx: Transaction; fee: number | null }> {
  invariant(formState.to, 'Recipient address is missing');
  invariant(formState.tokenAssetCode, 'Token mint address is missing');
  invariant(formState.tokenValue, 'Token amount is missing');
  const sender = new PublicKey(from);
  const recipient = new PublicKey(formState.to);
  const connection = new Connection(Networks.getNetworkRpcUrlInternal(network));
  const latest = await connection.getLatestBlockhash();
  const tx = new Transaction({ feePayer: sender, recentBlockhash: latest.blockhash });
  if (Networks.isNativeAsset(position.asset, network)) {
    let lamports = BigInt(commonToBase(formState.tokenValue, 9).toFixed(0, BigNumber.ROUND_DOWN));
    tx.add(SystemProgram.transfer({ fromPubkey: sender, toPubkey: recipient, lamports }));
    if (position.quantity != null && lamports === BigInt(position.quantity)) {
      const units = Math.max(500, Math.min(1_400_000, (await connection.simulateTransaction(tx)).value.unitsConsumed ?? 100_000) * 1.2);
      const probe = new Transaction({ feePayer: sender, recentBlockhash: latest.blockhash }).add(
        SystemProgram.transfer({ fromPubkey: sender, toPubkey: recipient, lamports }),
        ComputeBudgetProgram.setComputeUnitLimit({ units }),
        ComputeBudgetProgram.setComputeUnitPrice({ microLamports: Math.floor(100_000_000_000 / units) }),
      );
      const fee = await probe.getEstimatedFee(connection);
      if (fee && fee > 0) {
        lamports -= BigInt(fee);
        tx.instructions = [SystemProgram.transfer({ fromPubkey: sender, toPubkey: recipient, lamports })];
      }
    }
  } else {
    const address = getAddress({ asset: position.asset, chain: createChain(network.id) });
    invariant(address, 'Token implementation must be a solana address');
    const mint = new PublicKey(address);
    const source = getAssociatedTokenAddress(mint, sender);
    const destination = getAssociatedTokenAddress(mint, recipient);
    const instructions: TransactionInstruction[] = [];
    if (!(await connection.getAccountInfo(destination))) {
      instructions.push(createAssociatedTokenAccountInstruction({ payer: sender, associatedToken: destination, owner: recipient, mint }));
    }
    const decimals = await getMintDecimals(connection, mint);
    instructions.push(createTransferInstruction({ source, destination, owner: sender, amount: BigInt(commonToBase(formState.tokenValue, decimals).toFixed(0, BigNumber.ROUND_DOWN)) }));
    tx.add(...instructions);
  }
  const consumed = (await connection.simulateTransaction(tx)).value.unitsConsumed ?? 100_000;
  const units = Math.max(500, Math.min(1_400_000, consumed * 1.2));
  tx.add(ComputeBudgetProgram.setComputeUnitLimit({ units }));
  tx.add(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: Math.floor(100_000_000_000 / units) }));
  return { tx, fee: await tx.getEstimatedFee(connection) };
}

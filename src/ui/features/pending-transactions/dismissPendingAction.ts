import bs58 from 'bs58';
import { ethers } from 'ethers';
import { base64ToUint8Array } from 'src/modules/crypto/convert';
import type { PendingAction } from 'src/modules/zerion-api/requests/wallet-get-actions';
import type { DismissActionProof } from 'src/modules/zerion-api/requests/transaction-dismiss-action';
import type { MessageContextParams } from 'src/shared/types/SignatureContextParams';
import { SignLockBusyError, SignLockCancelledError, untilAborted, type SignLock } from './signLock';

export const DISMISS_PROOF_TTL_SECONDS = 3600;
export function getDismissMessage(actionId: string, expireAt: number): string {
  return `Hide this transaction.\n\n\n\n\nzerion:dismiss-action:${actionId}:${expireAt}`;
}
export function getDismissExpireAt(nowMs: number): number { return Math.floor(nowMs / 1000) + DISMISS_PROOF_TTL_SECONDS; }

function solanaBytes(value: string): Uint8Array | undefined {
  const readers = [
    () => ethers.getBytes(value.startsWith('0x') ? value : `0x${value}`),
    () => bs58.decode(value),
    () => { if (!/^[\w+/]+={0,2}$/.test(value)) throw new Error(); return base64ToUint8Array(value); },
  ];
  for (const read of readers) {
    try { const bytes = read(); if (bytes.length === 64) return bytes; } catch { continue; }
  }
}
export function toBase58SolanaSignature(signature: string): string {
  const bytes = solanaBytes(signature);
  if (!bytes) throw new Error('Unexpected Solana signature format');
  return bs58.encode(bytes);
}
export function toHexEvmSignature(signature: string): string {
  const value = signature.startsWith('0x') ? signature : `0x${signature}`;
  if (!/^0x[\da-f]+$/i.test(value)) throw new Error('Unexpected EVM signature format');
  return value;
}

export type DismissSigner =
  | { kind: 'software'; ecosystem: 'evm' | 'solana'; signMessage(params: { signerAddress: string; message: string; messageContextParams: MessageContextParams }): Promise<string>; solanaSignMessageWithAddress(params: { signerAddress: string; messageHex: string } & MessageContextParams): Promise<{ signatureSerialized: string }> }
  | { kind: 'ledger'; ecosystem: 'evm' | 'solana'; personalSign(message: string): Promise<string>; solana_signMessage(messageHex: string): Promise<string> };

export async function signDismissMessage({ signer, address, message, messageContextParams }: {
  signer: DismissSigner; address: string; message: string; messageContextParams: MessageContextParams;
}): Promise<string> {
  if (signer.ecosystem === 'evm') {
    const raw = signer.kind === 'software'
      ? await signer.signMessage({ signerAddress: address, message, messageContextParams })
      : await signer.personalSign(message);
    return toHexEvmSignature(raw);
  }
  const messageHex = ethers.hexlify(ethers.toUtf8Bytes(message));
  const raw = signer.kind === 'software'
    ? (await signer.solanaSignMessageWithAddress({ signerAddress: address, messageHex, ...messageContextParams })).signatureSerialized
    : await signer.solana_signMessage(messageHex);
  return toBase58SolanaSignature(raw);
}

export type DismissPendingActionResult = { kind: 'dismissed' } | { kind: 'cancelled' };
export interface DismissPendingActionDeps {
  lock: SignLock;
  nowMs(): number;
  confirmAndSign(request: { item: PendingAction; message: string }, signal: AbortSignal): Promise<string | null>;
  dismissAction(params: { actionId: string; proof: DismissActionProof }): Promise<unknown>;
  onDismissed(item: PendingAction): void;
}

export async function dismissPendingAction(item: PendingAction, deps: DismissPendingActionDeps): Promise<DismissPendingActionResult> {
  const hold = deps.lock.acquire({ pendingActionId: item.pendingActionId, kind: 'dismiss' });
  if (!hold) throw new SignLockBusyError();
  try {
    const expireAt = getDismissExpireAt(deps.nowMs());
    const signature = await untilAborted(
      deps.confirmAndSign({ item, message: getDismissMessage(item.pendingActionId, expireAt) }, hold.signal),
      hold.signal,
    );
    if (signature == null) return { kind: 'cancelled' };
    await untilAborted(deps.dismissAction({ actionId: item.pendingActionId, proof: { address: item.address, expireAt, signature } }), hold.signal);
    deps.onDismissed(item);
    return { kind: 'dismissed' };
  } catch (error) {
    if (error instanceof SignLockCancelledError) return { kind: 'cancelled' };
    throw error;
  } finally { hold.release(); }
}

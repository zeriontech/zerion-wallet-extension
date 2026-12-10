import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { formatUnits } from 'ethers';
import {
  decodeSafeTx,
  type DecodedSafeTx,
  type SafeTxCall,
} from 'src/modules/ethereum/message-signing/decodeSafeTx';
import type { TypedData } from 'src/modules/ethereum/message-signing/TypedData';
import type { NetworkInfo } from 'src/modules/networks/NetworkInfo';
import { getBaseAssetDecimals } from 'src/modules/networks/NetworkInfo';
import type { ExternallyOwnedAccount } from 'src/shared/types/ExternallyOwnedAccount';
import { isDeviceAccount, isHardwareContainer } from 'src/shared/types/validators';
import { getWalletGroupByAddress } from 'src/ui/shared/requests/getWalletGroupByAddress';

export const SAFE_APP_ORIGIN = 'https://app.safe.global';

const zeroAddress = '0x0000000000000000000000000000000000000000';

function isLedgerGroup(group: Awaited<ReturnType<typeof getWalletGroupByAddress>>) {
  const container = group?.walletContainer;
  if (!container || !isHardwareContainer(container) || container.provider !== 'ledger') return false;
  const vendorId = container.device.vendorId;
  return vendorId == null || vendorId === 0x2c97;
}

function Call({ call, decoded, network }: { call: SafeTxCall; decoded: DecodedSafeTx; network: NetworkInfo }) {
  let title = 'Contract call';
  let amount: string | null = null;
  if (call.kind === 'native') {
    title = 'Native transfer';
    const decimals = getBaseAssetDecimals(network);
    amount = decimals == null ? call.value.toString() : formatUnits(call.value, decimals);
  } else if (call.kind === 'erc20-transfer') {
    title = 'Token transfer';
    amount = call.amount?.toString() ?? '';
  } else if (call.kind === 'inner-delegatecall') {
    title = 'Delegatecall inside batch';
  } else if (call.kind === 'not-decoded') {
    title = decoded.batch?.knownMultiSendCallOnly && call.value === 0n
      ? 'Batch, not decoded'
      : 'Delegatecall to an unknown contract, not decoded';
  }
  return (
    <section>
      <strong>{title}</strong>
      {amount != null ? <div>Amount: {amount}{call.kind === 'native' && network.baseAsset?.symbol ? ` ${network.baseAsset.symbol}` : ''}</div> : null}
      <div>To: {call.recipient ?? call.to}</div>
      {call.data !== '0x' ? <div>Data: {call.data}</div> : null}
    </section>
  );
}

function Hash({ label, value }: { label: string; value: string }) {
  return <div><span>{label}: </span><code>{value}</code></div>;
}

export function SafeTxDetails({
  origin,
  wallet,
  typedData,
  network,
  showNetwork,
}: {
  origin: string;
  wallet: ExternallyOwnedAccount;
  typedData: TypedData;
  network: NetworkInfo;
  showNetwork: boolean;
}) {
  const decoded = useMemo(
    () => origin === SAFE_APP_ORIGIN ? decodeSafeTx(typedData) : null,
    [origin, typedData],
  );
  const device = isDeviceAccount(wallet);
  const groupQuery = useQuery({
    queryKey: ['getWalletGroupByAddress', wallet.address],
    queryFn: () => getWalletGroupByAddress(wallet.address),
    enabled: device,
    staleTime: Infinity,
    suspense: false,
  });
  if (!decoded || !device || !isLedgerGroup(groupQuery.data)) return null;
  const networkLabel = network.specification?.eip155?.chainId === decoded.chainId
    ? network.name
    : `Chain ${decoded.chainId}`;
  const refund = decoded.refund;
  return (
    <section style={{ padding: 16, overflowWrap: 'anywhere' }}>
      <strong>Safe transaction details</strong>
      <div>Safe: {decoded.safe}</div>
      {!showNetwork ? <div>Network: {networkLabel}</div> : null}
      <div>Nonce: {decoded.nonce.toString()}</div>
      <div>Calls</div>
      {decoded.calls.map((call, index) => <Call key={index} call={call} decoded={decoded} network={network} />)}
      {refund ? (
        <section>
          <strong>Refund</strong>
          {refund.gasPrice ? <div>Gas price: {refund.gasPrice.toString()}</div> : null}
          {refund.safeTxGas ? <div>Safe tx gas: {refund.safeTxGas.toString()}</div> : null}
          {refund.baseGas ? <div>Base gas: {refund.baseGas.toString()}</div> : null}
          {refund.gasToken.toLowerCase() !== zeroAddress ? <div>Gas token: {refund.gasToken}</div> : null}
          {refund.refundReceiver.toLowerCase() !== zeroAddress ? <div>Refund receiver: {refund.refundReceiver}</div> : null}
        </section>
      ) : null}
      <div>Hashes</div>
      <Hash label="SafeTx hash" value={decoded.hashes.safeTxHash} />
      <Hash label="Domain hash" value={decoded.hashes.domainHash} />
      <Hash label="Message hash" value={decoded.hashes.messageHash} />
    </section>
  );
}

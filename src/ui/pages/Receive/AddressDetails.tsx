import React, { useRef } from 'react';
import { QRCode } from 'react-qrcode-logo';
import { toChecksumAddress } from 'src/modules/ethereum/toChecksumAddress';
import { getAddressType } from 'src/shared/wallet/classifiers';
import { WalletAvatar } from 'src/ui/components/WalletAvatar';
import { middleTruncate } from 'src/ui/shared/middleTruncate';
import { useCopyToClipboard } from 'src/ui/shared/useCopyToClipboard';
import { useProfileName, WalletNameType } from 'src/ui/shared/useProfileName';
import * as styles from './styles.module.css';

const safeHandle = /^[a-z0-9.-]+$/i;

function CopyRow({ label, value, copyText }: { label: string; value: string; copyText: string }) {
  const copy = useCopyToClipboard({ text: copyText });
  return <button className={styles.payloadRow} title={`Copy ${label.toLowerCase()}`} type="button" onClick={copy.handleCopy}>
    <span><small>{label}</small><strong>{value}</strong></span><span aria-hidden>{copy.isSuccess ? '✓' : '⎘'}</span>
  </button>;
}

export function AddressDetails({ address, walletName }: { address: string; walletName?: string | null }) {
  const checksum = getAddressType(address) === 'evm' ? toChecksumAddress(address) : address;
  const profile = useProfileName({ address, name: walletName ?? null }, { padding: 6 });
  const handle = profile.type === WalletNameType.domain && safeHandle.test(profile.value) && profile.value.includes('.') && !profile.value.startsWith('.') && !profile.value.endsWith('.') ? profile.value : null;
  const short = middleTruncate({ value: checksum, leadingLettersCount: 6, trailingLettersCount: 4 });
  const copy = useCopyToClipboard({ text: checksum });
  const networks = useRef<HTMLDialogElement>(null);
  return <section className={styles.details}>
    <header className={styles.walletName}><span className={styles.avatarRing}><WalletAvatar address={address} size={32} /></span><h2>{profile.value}</h2></header>
    <div className={styles.qrPlate}><QRCode value={checksum} quietZone={16} qrStyle="dots" eyeRadius={8} size={176} /></div>
    <div className={`${styles.glass} ${styles.payloadPanel}`}>
      <CopyRow label="Wallet address" value={checksum} copyText={checksum} />
      <div className={styles.payloadDivider} />
      <CopyRow label="Zerion profile" value={`app.zerion.io/${handle ?? short}`} copyText={`https://app.zerion.io/${handle ?? checksum}`} />
    </div>
    <button className={styles.networksButton} type="button" onClick={() => networks.current?.showModal()}>Supported networks</button>
    <dialog ref={networks}><h2>Supported Networks</h2><p>These are the blockchains Zerion supports for sending, receiving, and managing assets.</p><button type="button" onClick={() => networks.current?.close()}>Got it!</button></dialog>
    <button type="button" onClick={copy.handleCopy}>{copy.isSuccess ? 'Copied' : 'Copy Address'}</button>
  </section>;
}

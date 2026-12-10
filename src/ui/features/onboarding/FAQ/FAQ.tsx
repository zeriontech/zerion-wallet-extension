import React from 'react';
const FAQ = ({ children }: { children: React.ReactNode }) => <section>{children}</section>;
export function SecretKeyFAQ() {
  return <FAQ>Secret keys must remain private.</FAQ>;
}
export function PhraseFAQ() {
  return <FAQ>Recovery phrases restore your wallet.</FAQ>;
}
export function PasswordFAQ() {
  return <FAQ>Your password protects this device.</FAQ>;
}
export function SelectWalletsFAQ() {
  return <FAQ>Select the wallets to import.</FAQ>;
}

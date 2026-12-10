import React from 'react';
export function QRCodeDialog({ myReferralLink }: { myReferralLink: string }) {
  return <dialog open>{myReferralLink}</dialog>;
}

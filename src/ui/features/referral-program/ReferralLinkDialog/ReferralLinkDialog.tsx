import React from 'react';
export function ReferralLinkDialog({ myReferralLink }: { myReferralLink: string }) {
  return <dialog open>{myReferralLink}</dialog>;
}

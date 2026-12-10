import React from 'react';
export function InviteLinkDialog({ inviteUrl }: { inviteUrl: string }) {
  return (
    <dialog open>
      <a href={inviteUrl}>{inviteUrl}</a>
    </dialog>
  );
}

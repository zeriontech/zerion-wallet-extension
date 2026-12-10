import React from 'react';

export function ViewError({ title = 'Unable to perform this action right now', subtitle = 'Please try again and report the issue if it persists.', error }: {
  title?: string; subtitle?: string | null; error?: Error | null;
}) {
  return <main><h1>{title}</h1>{subtitle ? <p>{subtitle}</p> : null}<section><strong>Error Details</strong><p>{error?.message || "We crashed. And don't know why"}</p></section><button type="button" onClick={() => window.location.reload()}>Try Again</button></main>;
}

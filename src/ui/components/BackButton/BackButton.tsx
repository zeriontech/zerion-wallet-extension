import React from 'react';
import { Button } from 'src/ui/ui-kit/Button';

export function BackButton(props: any) {
  return <Button kind="ghost" aria-label="Back" {...props}>‹</Button>;
}

import React from 'react';

export interface CustomFormDefaults {
  priorityFee: string | null;
  maxFee: string | null;
  baseFee: string | null;
  gasLimit: string | null;
}

export function NetworkFeeCustomForm(props: any) {
  return <form {...props} />;
}

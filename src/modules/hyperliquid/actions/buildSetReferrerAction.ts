import type { ExchangeSetReferrerAction } from './types';
export const buildSetReferrerAction = ({ code }: { code: string }): ExchangeSetReferrerAction => ({
  type: 'setReferrer',
  code,
});

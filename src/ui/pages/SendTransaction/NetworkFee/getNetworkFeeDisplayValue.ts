import type { NetworkFeeSpeed } from 'src/shared/types/TransactionConfiguration';
import { NETWORK_SPEED_TO_TITLE, SHOW_FAST_LEVEL_LABEL } from './constants';

export function getNetworkFeeDisplayValue({
  speed,
  time,
  feeValueFormatted,
  feeValuePrefix,
  customViewOnly,
}: {
  speed: NetworkFeeSpeed;
  time: string | undefined;
  feeValueFormatted: string | undefined;
  feeValuePrefix: string;
  customViewOnly: boolean;
}): string | null {
  if (!feeValueFormatted) return null;
  const amount = `${feeValuePrefix}${feeValueFormatted}`;
  if (customViewOnly) {
    const labels = speed === 'custom'
      ? [time, NETWORK_SPEED_TO_TITLE.custom]
      : [time || NETWORK_SPEED_TO_TITLE[speed]];
    return [...labels, amount].filter(Boolean).join(' · ');
  }
  return speed === 'fast' && !SHOW_FAST_LEVEL_LABEL
    ? `${time || NETWORK_SPEED_TO_TITLE.fast} · ${amount}`
    : amount;
}

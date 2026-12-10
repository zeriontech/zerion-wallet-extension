import type { GlobalPreferences } from 'src/shared/types/GlobalPreferences';
import dayjs from 'src/shared/date';

export const TESTING = process.env.NODE_ENV !== 'production';
export enum TurnOffDuration { oneHour, untilTomorrow, forever }
export interface SubmitData { origin: '<all_urls>' | string; duration: TurnOffDuration }

function expiration(duration: TurnOffDuration) {
  if (duration === TurnOffDuration.oneHour) return Date.now() + (TESTING ? 40_000 : 3_600_000);
  if (duration === TurnOffDuration.forever) return null;
  if (duration === TurnOffDuration.untilTomorrow) {
    const now = dayjs();
    return (now.hour() < 3 ? now : now.add(1, 'day')).hour(9).valueOf();
  }
  throw new Error('Unexpected duration enum');
}

export function createInjectionPreference(
  preferences: GlobalPreferences,
  form: SubmitData,
): Pick<GlobalPreferences, 'providerInjection'> {
  return { providerInjection: { ...preferences.providerInjection, [form.origin]: { expires: expiration(form.duration) } } };
}

export function disableInjectionPreference(
  preferences: GlobalPreferences,
  pattern: string | null,
): Pick<GlobalPreferences, 'providerInjection'> {
  if (!preferences.providerInjection || !pattern) return {};
  const providerInjection = { ...preferences.providerInjection };
  delete providerInjection[pattern];
  return { providerInjection };
}

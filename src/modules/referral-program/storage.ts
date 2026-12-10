import { BrowserStorage } from 'src/background/webapis/storage';

interface ReferrerData {
  referralCode: string;
  [key: string]: unknown;
}

const key = 'referral-program/referrer-2024-10-10';

export async function readSavedReferrerData() {
  return await BrowserStorage.get<ReferrerData>(key);
}

export async function saveReferrerData(referrerData: ReferrerData) {
  await BrowserStorage.set(key, referrerData);
}

export type ConfidentialDecryptTrigger = 'panel' | 'value';
export type ConfidentialAnalyticsEvent =
  | { name: 'decrypt_started' | 'decrypt_succeeded' | 'decrypt_failed'; trigger: ConfidentialDecryptTrigger }
  | { name: 'dialogShown'; params: { trigger: ConfidentialDecryptTrigger; permit_count: number } }
  | { name: 'decryptDismissed'; params: { stage: 'intro' | 'signing' | 'failed' } }
  | { name: 'decryptStarted' | 'decryptCompleted'; params: { permit_count: number } }
  | { name: 'decryptFailed'; params: { index: number; reason: 'rejected' | 'error' } }
  | { name: 'permitSigned'; params: { chain: string; index: number } };
export const CONFIDENTIAL_EVENT_NAMES = { decrypt_started: 'Confidential Decrypt Started', decrypt_succeeded: 'Confidential Decrypt Succeeded', decrypt_failed: 'Confidential Decrypt Failed' } as const;

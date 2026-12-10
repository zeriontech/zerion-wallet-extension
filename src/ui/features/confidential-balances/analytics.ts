import { walletPort } from 'src/ui/shared/channels';
import type { ConfidentialAnalyticsEvent } from 'src/shared/types/confidential-events';
export function trackConfidentialEvent(event: ConfidentialAnalyticsEvent) { void walletPort.request('trackUiEvent', { name: 'confidentialAnalyticsEvent', data: event }).catch(() => null); }

import { BrowserStorage } from '../../background/webapis/storage';
import { analyticsIdKey } from './analyticsId';
export const setAnalyticsId = (id: string) => BrowserStorage.set(analyticsIdKey, id);

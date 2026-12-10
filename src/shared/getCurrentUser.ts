import { BrowserStorage } from '../background/webapis/storage';
export const currentUserKey = 'currentUser';
export const getCurrentUser = () => BrowserStorage.get(currentUserKey);

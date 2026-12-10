import { PersistentStore } from '../../../modules/persistent-store';
export class DeviceIdStore extends PersistentStore<string | undefined> { constructor() { super('deviceId', () => crypto.randomUUID()); } }
export const deviceIdStore = new DeviceIdStore();

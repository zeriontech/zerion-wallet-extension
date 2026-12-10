import { PersistentStore } from '../../../modules/persistent-store';
export class UserLifecycleStore extends PersistentStore<Record<string, unknown>> { constructor() { super('userLifecycle', () => ({})); } }
export const userLifecycleStore = new UserLifecycleStore();

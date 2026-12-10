export type Passkey = { id: string; publicKey: string };
export interface User { id: string; passwordHash?: string; passkey?: Passkey }
export interface PublicUser { id: string; hasPassword?: boolean; hasPasskey?: boolean }

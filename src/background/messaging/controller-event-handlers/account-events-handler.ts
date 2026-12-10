export function handleAccountEvents({ account }: { account: { on?(event: string, listener: (...args: unknown[]) => void): void } }) { return account; }

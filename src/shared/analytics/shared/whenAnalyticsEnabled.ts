export function whenAnalyticsEnabled<Args extends unknown[]>(isEnabled: () => Promise<boolean>, listener: (...args: Args) => void | Promise<void>) {
  return async (...args: Args) => { if (await isEnabled()) await listener(...args); };
}

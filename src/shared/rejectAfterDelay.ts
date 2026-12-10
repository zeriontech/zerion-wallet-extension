export const rejectAfterDelay = (ms: number, requestName: string) =>
  new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`${requestName} timed out`)), ms));

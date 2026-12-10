export type TrackedSwapAsset = { id: string; symbol: string; chain: string };
export type QuoteErrorContext = { inputAsset?: TrackedSwapAsset; outputAsset?: TrackedSwapAsset; message?: string };

export const getAbsoluteChange24h = (value: number, relativeChange: number) =>
  relativeChange === -1 ? value : (value * relativeChange) / (1 + relativeChange);

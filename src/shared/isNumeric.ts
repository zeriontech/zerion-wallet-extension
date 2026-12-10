export function isNumeric(value: number | string) { return !Array.isArray(value) && value !== '' && !Number.isNaN(Number(value)); }

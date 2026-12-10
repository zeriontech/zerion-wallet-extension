export function startOfDate(value: number) { const date = new Date(value); date.setHours(0,0,0,0); return date.getTime(); }

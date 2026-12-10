export function normalizedIncludes(haystack: string, needle: string) { return haystack.normalize('NFKD').toLowerCase().includes(needle.normalize('NFKD').toLowerCase()); }

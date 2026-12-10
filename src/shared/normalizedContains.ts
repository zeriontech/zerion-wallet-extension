const stripMarks = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const normalizedContains = (haystack: string, needle: string) => stripMarks(haystack).includes(stripMarks(needle));

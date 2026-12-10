export type QuestPattern = 0 | 1 | 2 | 3;
export type QuestGradient = QuestPattern;
export const QUEST_PATTERN_URLS: Record<QuestPattern, string> = {
  0: 'https://cdn.zerion.io/images/dna-assets/quest-pattern-0.svg',
  1: 'https://cdn.zerion.io/images/dna-assets/quest-pattern-1.svg',
  2: 'https://cdn.zerion.io/images/dna-assets/quest-pattern-2.svg',
  3: 'https://cdn.zerion.io/images/dna-assets/quest-pattern-3.svg',
};
export const QUEST_PATTERN_SIZES: Record<QuestPattern, string> = {
  0: '120px 120px',
  1: '120px 120px',
  2: '100px 100px',
  3: '180px 180px',
};
export const QUEST_GRADIENTS: Record<QuestGradient, string> = {
  0: 'radial-gradient(122% 100% at 50% 0%, #BE20B8 0%, rgba(253, 187, 108, 0.00) 100%)',
  1: 'radial-gradient(122% 100% at 50% 0%, #2962EF 0%, rgba(31, 194, 96, 0.00) 100%)',
  2: 'radial-gradient(122% 100% at 50% 0%, #E58B0B 0%, rgba(219, 58, 72, 0.00) 100%)',
  3: 'radial-gradient(122% 100% at 50% 0%, #01A643 0%, rgba(219, 58, 72, 0.00) 100%)',
};
export const QUEST_BACKGROUND_COLOR = { light: '#f2f7ff', dark: '#29292c' };
export const QUEST_GRADIENT_OPACITY = { light: 0.16, dark: 0.32 };
export const QUEST_PATTERN_OPACITY = { light: 0.06, dark: 0.12 };
export function getQuestPatternBackground(pattern: QuestPattern) {
  return `url(${QUEST_PATTERN_URLS[pattern]}) lightgray 0% 0% / ${QUEST_PATTERN_SIZES[pattern]} repeat`;
}
export function getQuestBackgroundForAddress(address: string): {
  pattern: QuestPattern;
  gradient: QuestGradient;
} {
  let hash = 2166136261;
  for (const char of address.toLowerCase()) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  hash >>>= 0;
  return { pattern: (hash % 4) as QuestPattern, gradient: ((hash >>> 8) % 4) as QuestGradient };
}

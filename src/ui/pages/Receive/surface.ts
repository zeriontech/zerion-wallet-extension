import type { CSSProperties } from 'react';
import { useStore } from 'src/shared/store/useStore';
import { Theme, themeStore } from 'src/ui/features/appearance';
import { QUEST_BACKGROUND_COLOR, QUEST_GRADIENT_OPACITY, QUEST_PATTERN_OPACITY } from 'src/ui/shared/questBackground';

const values = {
  [Theme.light]: {
    '--quest-background-color': QUEST_BACKGROUND_COLOR.light,
    '--quest-gradient-opacity': QUEST_GRADIENT_OPACITY.light,
    '--quest-pattern-opacity': QUEST_PATTERN_OPACITY.light,
    '--glass-fill': 'rgba(255, 255, 255, 0.58)',
    '--glass-fill-hover': 'rgba(255, 255, 255, 0.92)',
    '--glass-line': 'rgba(255, 255, 255, 0.72)',
    '--glass-shadow': '0 8px 24px rgba(0, 0, 0, 0.12)',
  },
  [Theme.dark]: {
    '--quest-background-color': QUEST_BACKGROUND_COLOR.dark,
    '--quest-gradient-opacity': QUEST_GRADIENT_OPACITY.dark,
    '--quest-pattern-opacity': QUEST_PATTERN_OPACITY.dark,
    '--glass-fill': 'rgba(255, 255, 255, 0.07)',
    '--glass-fill-hover': 'rgba(255, 255, 255, 0.17)',
    '--glass-line': 'rgba(255, 255, 255, 0.1)',
    '--glass-shadow': '0 8px 24px rgba(0, 0, 0, 0.4)',
  },
} as Record<Theme, CSSProperties>;

export function useReceiveSurfaceVariables() {
  return values[useStore(themeStore).theme];
}

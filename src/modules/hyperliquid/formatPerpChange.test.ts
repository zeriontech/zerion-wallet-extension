import { minus } from 'src/shared/typography';
import { formatPerpChange } from './formatPerpChange';

describe('formatPerpChange', () => {
  test('turns the fraction into a signed percentage', () => {
    expect(formatPerpChange(0.018208)).toBe('+1.82%');
    expect(formatPerpChange(-0.0062)).toBe(`${minus}0.62%`);
    expect(formatPerpChange(0.35)).toBe('+35%');
    expect(formatPerpChange(0)).toBe('0%');
  });
});

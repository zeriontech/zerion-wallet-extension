import { describe, expect, test } from 'vitest';
import { Strength, estimatePasswordStrengh } from 'src/shared/validation/password-strength';
import { prepareUserInputSeedOrPrivateKey } from 'src/ui/shared/prepareUserInputSeedOrPrivateKey';

describe('onboarding input handling', () => {
  test('normalizes recovery phrases while preserving case-sensitive private keys', () => {
    const phrase =
      'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
    const mixedWhitespace =
      '  ABANDON\tabandon\nAbandon abandon abandon abandon abandon abandon abandon abandon abandon about  ';
    const privateKey =
      'DqaqAu6gep4fQwtE6xkaFRj9hrNZX9dtvDZ1X1Agwaxeyhgu8Ncr3GbZya9xfXMchHEES3qTZAZWARVJXAQ8uUo';

    expect(prepareUserInputSeedOrPrivateKey('')).toBe('');
    expect(prepareUserInputSeedOrPrivateKey(' \t\n ')).toBe('');
    expect(prepareUserInputSeedOrPrivateKey(mixedWhitespace)).toBe(phrase);
    expect(prepareUserInputSeedOrPrivateKey(privateKey)).toBe(privateKey);
  });

  test('accepts exactly 64 valid private-key bytes and leaves adjacent invalid inputs unchanged', () => {
    const minimumBytes = Array.from({ length: 64 }, () => 0);
    const maximumBytes = Array.from({ length: 64 }, () => 255);
    const tooShort = JSON.stringify(minimumBytes.slice(0, 63));
    const tooLong = JSON.stringify([...minimumBytes, 0]);
    const byteTooSmall = JSON.stringify([...minimumBytes.slice(0, 63), -1]);
    const byteTooLarge = JSON.stringify([...maximumBytes.slice(0, 63), 256]);

    expect(prepareUserInputSeedOrPrivateKey(JSON.stringify(minimumBytes))).toBe(
      '1111111111111111111111111111111111111111111111111111111111111111',
    );
    expect(prepareUserInputSeedOrPrivateKey(JSON.stringify(maximumBytes))).toBe(
      '67rpwLCuS5DGA8KGZXKsVQ7dnPb9goRLoKfgGbLfQg9WoLUgNY77E2jT11fem3coV9nAkguBACzrU1iyZM4B8roQ',
    );
    expect(prepareUserInputSeedOrPrivateKey(tooShort)).toBe(tooShort);
    expect(prepareUserInputSeedOrPrivateKey(tooLong)).toBe(tooLong);
    expect(prepareUserInputSeedOrPrivateKey(byteTooSmall)).toBe(byteTooSmall);
    expect(prepareUserInputSeedOrPrivateKey(byteTooLarge)).toBe(byteTooLarge);
  });

  test('classifies password strength on every length boundary', () => {
    expect(estimatePasswordStrengh('')).toEqual({
      strength: Strength.weak,
      someLowerCase: false,
      someUpperCase: false,
      someSymbols: false,
      someNumbers: false,
      minLength: false,
      length: 0,
    });
    expect(estimatePasswordStrengh('Aa1!a').minLength).toBe(false);
    expect(estimatePasswordStrengh('Aa1!aa').minLength).toBe(true);
    expect(estimatePasswordStrengh('Aa1!aaaaa').strength).toBe(Strength.weak);
    expect(estimatePasswordStrengh('Aa1!aaaaaa').strength).toBe(Strength.medium);
    expect(estimatePasswordStrengh('Aa1!aaaaaaaaa').strength).toBe(Strength.medium);
    expect(estimatePasswordStrengh('Aa1!aaaaaaaaaa').strength).toBe(Strength.strong);
    expect(estimatePasswordStrengh('Aa1!aaaaaaaaaaaaaaa').strength).toBe(Strength.strong);
    expect(estimatePasswordStrengh('aaaaaaaaaaaaaaaaaaaa').strength).toBe(Strength.weak);
    expect(estimatePasswordStrengh('abcdeabcdeabcdeabcde').strength).toBe(Strength.medium);
    expect(estimatePasswordStrengh('abcdefghabcdefghabcd').strength).toBe(Strength.strong);
  });
});

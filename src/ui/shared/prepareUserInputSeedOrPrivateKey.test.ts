import { prepareUserInputSeedOrPrivateKey } from './prepareUserInputSeedOrPrivateKey';

const lowercasePhrase =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';

describe('prepareUserInputSeedOrPrivateKey', () => {
  test('lowercases a recovery phrase with capital letters', () => {
    const titleCasePhrase =
      'Abandon Abandon Abandon Abandon Abandon Abandon Abandon Abandon Abandon Abandon Abandon About';
    expect(prepareUserInputSeedOrPrivateKey(titleCasePhrase)).toBe(lowercasePhrase);
  });

  test('collapses whitespace before lowercasing a recovery phrase', () => {
    const messyPhrase =
      '  ABANDON\tabandon\nAbandon abandon abandon abandon abandon abandon abandon abandon abandon about  ';
    expect(prepareUserInputSeedOrPrivateKey(messyPhrase)).toBe(lowercasePhrase);
  });

  test('keeps a base58 private key untouched', () => {
    const privateKey =
      'DqaqAu6gep4fQwtE6xkaFRj9hrNZX9dtvDZ1X1Agwaxeyhgu8Ncr3GbZya9xfXMchHEES3qTZAZWARVJXAQ8uUo';
    expect(prepareUserInputSeedOrPrivateKey(privateKey)).toBe(privateKey);
  });

  test('normalizes a JSON byte array private key to base58', () => {
    const bytes = Array.from({ length: 64 }, (_, index) => (index * 7 + 11) % 256);
    expect(prepareUserInputSeedOrPrivateKey(JSON.stringify(bytes))).toBe(
      'DqaqAu6gep4fQwtE6xkaFRj9hrNZX9dtvDZ1X1Agwaxeyhgu8Ncr3GbZya9xfXMchHEES3qTZAZWARVJXAQ8uUo',
    );
  });
});

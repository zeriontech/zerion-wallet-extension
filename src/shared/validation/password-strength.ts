import { PASSWORD_MIN_LENGTH } from './user-input';
export enum Strength { weak, medium, strong }
export interface StrengthStats { minLength: boolean; someLowerCase: boolean; someUpperCase: boolean; someSymbols: boolean; someNumbers: boolean; strength: Strength; length: number }
export function estimatePasswordStrengh(value: string): StrengthStats {
  const someLowerCase = value.toLowerCase() !== value, someUpperCase = value.toUpperCase() !== value;
  const someNumbers = /\d/.test(value), someSymbols = [...value].some((char) => !/\d/.test(char) && char !== ' ' && char.toLowerCase() === char.toUpperCase());
  const score = Number(someLowerCase && someUpperCase) + Number(someNumbers) + Number(someSymbols), unique = new Set(value).size;
  const strength = value.length < 10 ? Strength.weak : value.length < 14 ? (score >= 2 ? Strength.medium : Strength.weak) : value.length < 20 ? (score >= 2 ? Strength.strong : Strength.medium) : unique < 5 ? Strength.weak : unique < 8 ? Strength.medium : Strength.strong;
  return { minLength: value.length >= PASSWORD_MIN_LENGTH, someLowerCase, someUpperCase, someSymbols, someNumbers, strength, length: value.length };
}

import type { ValidationResult } from './ValidationResult';
export const PASSWORD_MIN_LENGTH = 6;
export function validate({ password }: { password: string }): ValidationResult { return password.length < PASSWORD_MIN_LENGTH ? { valid: false, message: 'Password must have at least 6 characters' } : { valid: true, message: '' }; }

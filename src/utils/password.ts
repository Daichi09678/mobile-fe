const LOWER_REGEX = /[a-z]/;
const UPPER_REGEX = /[A-Z]/;
const DIGIT_REGEX = /[0-9]/;
const SPECIAL_REGEX = /[!@#$%^&*(),.?":{}|<>]/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,6}$/;

export interface PasswordChecks {
  hasMinLength: boolean;
  hasLower: boolean;
  hasUpper: boolean;
  hasDigit: boolean;
  hasSpecial: boolean;
}

export function evaluatePassword(password: string): PasswordChecks {
  return {
    hasMinLength: password.length >= 8,
    hasLower: LOWER_REGEX.test(password),
    hasUpper: UPPER_REGEX.test(password),
    hasDigit: DIGIT_REGEX.test(password),
    hasSpecial: SPECIAL_REGEX.test(password),
  };
}

export function validatePasswordError(password: string): string | null {
  const c = evaluatePassword(password);
  if (!c.hasMinLength) {
    return 'Kata sandi minimal 8 karakter.';
  }
  if (!c.hasLower) {
    return 'Kata sandi wajib mengandung minimal 1 huruf kecil (a–z). Contoh: Konser2026!';
  }
  if (!c.hasUpper) {
    return 'Kata sandi wajib mengandung minimal 1 huruf besar (A–Z). Contoh: Konser2026!';
  }
  if (!c.hasDigit) {
    return 'Kata sandi wajib mengandung minimal 1 angka (0–9). Contoh: Konser2026!';
  }
  if (!c.hasSpecial) {
    return 'Kata sandi wajib mengandung minimal 1 karakter khusus (! @ # $ % ^ & * . ?). Contoh: Konser2026!';
  }
  return null;
}

export function isValidEmailWithTld(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

/**
 * Normalize email: lowercase, trim. Supports subaddressing (user+tag@domain).
 * Max 254 chars per RFC 5321.
 */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase().slice(0, 254);
}

/**
 * RFC 5321–style check: local@domain, reasonable length.
 * Allows Unicode domains and subaddressing (user+tag@domain).
 */
export function isValidEmailFormat(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  if (normalized.length === 0 || normalized.length > 254) return false;
  const at = normalized.indexOf('@');
  if (at <= 0 || at === normalized.length - 1) return false;
  const local = normalized.slice(0, at);
  const domain = normalized.slice(at + 1);
  if (!/^[^\s@]+$/.test(local)) return false;
  if (!domain.includes('.')) return false;
  return true;
}

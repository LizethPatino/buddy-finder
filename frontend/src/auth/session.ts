/** Session expiry is decoded only for UI timing; the server verifies signatures. */
export function tokenExpiry(token: string): number | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3 || parts.some(part => !part)) return null;
    const payload: unknown = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (typeof payload === 'object' && payload !== null && 'exp' in payload &&
        typeof payload.exp === 'number' && Number.isFinite(payload.exp) &&
        Number.isFinite(payload.exp * 1000)) return payload.exp * 1000;
  } catch { /* Invalid token payload. */ }
  return null;
}

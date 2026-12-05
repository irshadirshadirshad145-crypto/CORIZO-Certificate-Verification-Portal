/**
 * Normalize a user-supplied or URL-supplied Certificate ID.
 * Trims whitespace, safely decodes URL encoding, and uppercases for canonical matching.
 */
export function normalizeCertificateId(rawId: string): string {
  try {
    return decodeURIComponent(rawId).trim().toUpperCase();
  } catch {
    return rawId.trim().toUpperCase();
  }
}

/**
 * Build the canonical verification URL for a given Certificate ID.
 */
export function buildVerificationUrl(certificateId: string, originOverride?: string): string {
  const cleanId = normalizeCertificateId(certificateId);
  const rawOrigin =
    originOverride ??
    (typeof window !== 'undefined' && window.location.origin ? window.location.origin : '');
  const cleanOrigin = rawOrigin.replace(/\/+$/, '');
  return `${cleanOrigin}/verify/${encodeURIComponent(cleanId)}`;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/**
 * Convert an HTML date input string ("2026-10-15") to certificate display format ("15 October 2026").
 */
export function formatIsoToCertificateDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    return isoDate.trim();
  }
  const year = Number.parseInt(match[1], 10);
  const monthIdx = Number.parseInt(match[2], 10) - 1;
  const day = Number.parseInt(match[3], 10);
  const monthName = MONTH_NAMES[monthIdx];
  if (!monthName || day < 1 || day > 31) {
    return isoDate.trim();
  }
  return `${day} ${monthName} ${year}`;
}

/**
 * Convert a display date ("15 October 2026") back to HTML date input string ("2026-10-15").
 */
export function parseCertificateDateToIso(displayDate: string): string {
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(displayDate.trim());
  if (isoMatch) {
    return displayDate.trim();
  }
  const parsed = Date.parse(displayDate);
  if (Number.isNaN(parsed)) {
    return '';
  }
  const d = new Date(parsed);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Calculate inclusive duration in days between two dates (accepts ISO or human-readable strings).
 */
export function calculateInclusiveDuration(startDate: string, endDate: string): string {
  if (!startDate || !endDate) {
    return '';
  }
  const start = Date.parse(startDate);
  const end = Date.parse(endDate);
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) {
    return '';
  }
  const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
  return diffDays === 1 ? '1 Day' : `${diffDays} Days`;
}

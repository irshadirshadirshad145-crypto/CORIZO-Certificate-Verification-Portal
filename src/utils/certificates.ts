import rawCertificates from '../data/certificates.json';
import type { CertificateRecord } from '../types/certificate';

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
 * Load all registered certificates while guaranteeing uniqueness of Certificate IDs.
 */
const registeredCertificates: CertificateRecord[] = (() => {
  const seen = new Set<string>();
  const validRecords: CertificateRecord[] = [];

  for (const item of rawCertificates as CertificateRecord[]) {
    const id = normalizeCertificateId(item.certificateId);
    if (!id || seen.has(id)) {
      continue;
    }
    seen.add(id);
    validRecords.push({
      ...item,
      certificateId: id,
    });
  }

  return validRecords;
})();

const certificateIndex = new Map<string, CertificateRecord>(
  registeredCertificates.map((record) => [record.certificateId, record])
);

/**
 * Look up a certificate strictly in the registered JSON database.
 * Returns null if the ID is empty or does not exist in the registry.
 */
export function findCertificateById(rawId: string | undefined | null): CertificateRecord | null {
  if (!rawId) {
    return null;
  }
  const normalized = normalizeCertificateId(rawId);
  if (!normalized) {
    return null;
  }
  return certificateIndex.get(normalized) ?? null;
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

/**
 * Generate a strictly unique Certificate ID (e.g., COR-2026-001, COR-2026-002).
 * Never returns an ID that already exists in `existingRecords`.
 */
export function generateUniqueCertificateId(
  existingRecords: Pick<CertificateRecord, 'certificateId'>[],
  year: number = new Date().getFullYear()
): string {
  const existingIds = new Set(
    existingRecords.map((r) => normalizeCertificateId(r.certificateId))
  );
  const prefix = `COR-${year}-`;

  let maxSequence = 0;
  for (const id of existingIds) {
    if (id.startsWith(prefix)) {
      const numericPart = Number.parseInt(id.slice(prefix.length), 10);
      if (Number.isFinite(numericPart) && numericPart > maxSequence) {
        maxSequence = numericPart;
      }
    }
  }

  let nextSequence = maxSequence + 1;
  let candidate = `${prefix}${String(nextSequence).padStart(3, '0')}`;
  while (existingIds.has(candidate)) {
    nextSequence += 1;
    candidate = `${prefix}${String(nextSequence).padStart(3, '0')}`;
  }

  return candidate;
}

/**
 * Calculate inclusive duration in days between two human-readable date strings.
 */
export function calculateInclusiveDuration(startDate: string, endDate: string): string {
  const start = Date.parse(startDate);
  const end = Date.parse(endDate);
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) {
    return 'N/A';
  }
  const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
  return diffDays === 1 ? '1 Day' : `${diffDays} Days`;
}

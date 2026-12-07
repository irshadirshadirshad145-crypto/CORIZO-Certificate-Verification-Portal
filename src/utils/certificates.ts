import { BASE_URL } from '../config';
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
 * Resolve the public base URL used for QR code verification links.
 * Priority: explicit override -> BASE_URL in src/config.ts -> VITE_PUBLIC_BASE_URL -> current browser origin.
 */
export function resolveBaseUrl(originOverride?: string): string {
  const envUrl =
    typeof import.meta !== 'undefined' &&
    typeof import.meta.env?.VITE_PUBLIC_BASE_URL === 'string'
      ? import.meta.env.VITE_PUBLIC_BASE_URL
      : '';

  const rawOrigin =
    originOverride?.trim() ||
    BASE_URL.trim() ||
    envUrl.trim() ||
    (typeof window !== 'undefined' && window.location.origin ? window.location.origin : '');

  return rawOrigin.replace(/\/+$/, '');
}

/**
 * Build the canonical verification URL for a given Certificate ID.
 */
export function buildVerificationUrl(certificateId: string, originOverride?: string): string {
  const cleanId = normalizeCertificateId(certificateId);
  const cleanOrigin = resolveBaseUrl(originOverride);
  return `${cleanOrigin}/verify/${encodeURIComponent(cleanId)}`;
}

/**
 * Build and validate an indexed map of registered certificates from the static JSON registry.
 */
function buildCertificateRegistry(): Map<string, CertificateRecord> {
  if (!Array.isArray(rawCertificates)) {
    throw new Error('Certificate registry data is malformed.');
  }

  const index = new Map<string, CertificateRecord>();
  for (const entry of rawCertificates as CertificateRecord[]) {
    if (!entry || typeof entry.certificateId !== 'string') {
      continue;
    }
    const id = normalizeCertificateId(entry.certificateId);
    if (!id || index.has(id)) {
      continue;
    }
    index.set(id, {
      certificateId: id,
      certificateType: entry.certificateType || 'Internship Certificate',
      studentName: entry.studentName,
      courseName: entry.courseName,
      category: entry.category,
      companyName: entry.companyName,
      startDate: entry.startDate,
      endDate: entry.endDate,
      duration: entry.duration,
      description: typeof entry.description === 'string' && entry.description.trim()
        ? entry.description.trim()
        : undefined,
      signatories: Array.isArray(entry.signatories) && entry.signatories.length > 0
        ? entry.signatories.filter(
            (s) => s && typeof s.name === 'string' && typeof s.title === 'string'
          )
        : undefined,
      status: entry.status === 'REVOKED' ? 'REVOKED' : 'ACTIVE',
    });
  }

  return index;
}

const certificateRegistry = buildCertificateRegistry();

export type LookupResult =
  | { status: 'verified'; certificate: CertificateRecord }
  | { status: 'revoked'; queriedId: string }
  | { status: 'invalid'; queriedId: string };

/**
 * Look up a Certificate ID strictly in the registered static JSON certificate database.
 * Never returns 'verified' unless the ID exists in the registry and is ACTIVE.
 */
export function verifyCertificateById(rawId: string | undefined | null): LookupResult {
  const normalized = rawId ? normalizeCertificateId(rawId) : '';
  if (!normalized || normalized.length > 64) {
    return { status: 'invalid', queriedId: normalized };
  }

  const matched = certificateRegistry.get(normalized);
  if (!matched) {
    return { status: 'invalid', queriedId: normalized };
  }

  if (matched.status === 'REVOKED') {
    return { status: 'revoked', queriedId: matched.certificateId };
  }

  return { status: 'verified', certificate: matched };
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

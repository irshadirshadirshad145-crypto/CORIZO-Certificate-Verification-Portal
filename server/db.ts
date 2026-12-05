import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

export type CertificateStatus = 'ACTIVE' | 'REVOKED';

export interface CertificateRow {
  certificate_id: string;
  certificate_type: string;
  student_name: string;
  course_name: string;
  category: string;
  company_name: string;
  start_date: string;
  end_date: string;
  duration: string;
  status: CertificateStatus;
  revoked_at: string | null;
  revocation_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface CertificateDto {
  certificateId: string;
  certificateType: string;
  studentName: string;
  courseName: string;
  category: string;
  companyName: string;
  startDate: string;
  endDate: string;
  duration: string;
  status: CertificateStatus;
  revokedAt: string | null;
  revocationReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CertificateInput {
  studentName: string;
  courseName: string;
  category: string;
  duration: string;
  companyName: string;
  startDate: string;
  endDate: string;
  certificateType?: string;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'corizo.db');
const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours
const SESSION_SIGNING_KEY =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS certificates (
    certificate_id TEXT PRIMARY KEY,
    certificate_type TEXT NOT NULL DEFAULT 'Internship Certificate',
    student_name TEXT NOT NULL,
    course_name TEXT NOT NULL,
    category TEXT NOT NULL,
    company_name TEXT NOT NULL DEFAULT 'CORIZO',
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    duration TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'REVOKED')),
    revoked_at TEXT,
    revocation_reason TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_certificates_status ON certificates(status);
  CREATE INDEX IF NOT EXISTS idx_certificates_created_at ON certificates(created_at DESC);

  CREATE TABLE IF NOT EXISTS admin_config (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    passcode_hash TEXT NOT NULL,
    passcode_salt TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_sessions (
    token_hash TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  );
`);

// Seed the genuine initial CORIZO certificate record once without overwriting updates.
const seedInitialRecordStmt = db.prepare(`
  INSERT OR IGNORE INTO certificates (
    certificate_id,
    certificate_type,
    student_name,
    course_name,
    category,
    company_name,
    start_date,
    end_date,
    duration,
    status,
    revoked_at,
    revocation_reason,
    created_at,
    updated_at
  ) VALUES (
    @certificate_id,
    @certificate_type,
    @student_name,
    @course_name,
    @category,
    @company_name,
    @start_date,
    @end_date,
    @duration,
    'ACTIVE',
    NULL,
    NULL,
    @timestamp,
    @timestamp
  )
`);

const initialTimestamp = new Date().toISOString();
seedInitialRecordStmt.run({
  certificate_id: 'COR-2026-001',
  certificate_type: 'Internship Certificate',
  student_name: 'MOHAMED IRSHAD S',
  course_name: 'DATA ANALYTICS',
  category: 'INTERNSHIP',
  company_name: 'CORIZO',
  start_date: '15 October 2026',
  end_date: '1 November 2026',
  duration: '18 Days',
  timestamp: initialTimestamp,
});

function rowToDto(row: CertificateRow): CertificateDto {
  return {
    certificateId: row.certificate_id,
    certificateType: row.certificate_type,
    studentName: row.student_name,
    courseName: row.course_name,
    category: row.category,
    companyName: row.company_name,
    startDate: row.start_date,
    endDate: row.end_date,
    duration: row.duration,
    status: row.status,
    revokedAt: row.revoked_at,
    revocationReason: row.revocation_reason,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function normalizeCertificateId(rawId: string): string {
  try {
    return decodeURIComponent(rawId).trim().toUpperCase();
  } catch {
    return rawId.trim().toUpperCase();
  }
}

export function getCertificateRecordById(rawId: string): CertificateDto | null {
  const cleanId = normalizeCertificateId(rawId);
  if (!cleanId || cleanId.length > 64) {
    return null;
  }
  const stmt = db.prepare(`SELECT * FROM certificates WHERE certificate_id = ?`);
  const row = stmt.get(cleanId) as CertificateRow | undefined;
  return row ? rowToDto(row) : null;
}

export function listCertificatesForAdmin(options?: {
  search?: string;
  status?: 'ALL' | CertificateStatus;
}): CertificateDto[] {
  const search = options?.search?.trim() ?? '';
  const status = options?.status ?? 'ALL';

  const clauses: string[] = [];
  const params: Record<string, string> = {};

  if (status === 'ACTIVE' || status === 'REVOKED') {
    clauses.push('status = @status');
    params.status = status;
  }

  if (search.length > 0) {
    clauses.push(
      '(certificate_id LIKE @query OR student_name LIKE @query OR course_name LIKE @query OR category LIKE @query OR company_name LIKE @query)'
    );
    params.query = `%${search}%`;
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const stmt = db.prepare(
    `SELECT * FROM certificates ${whereSql} ORDER BY created_at DESC, certificate_id DESC LIMIT 500`
  );
  const rows = stmt.all(params) as CertificateRow[];
  return rows.map(rowToDto);
}

function extractYear(startDate: string): number {
  const parsed = Date.parse(startDate);
  if (!Number.isNaN(parsed)) {
    const year = new Date(parsed).getFullYear();
    if (year >= 2000 && year <= 2100) {
      return year;
    }
  }
  const match = startDate.match(/\b(20\d{2})\b/);
  if (match) {
    return Number.parseInt(match[1], 10);
  }
  return new Date().getFullYear();
}

const createCertificateTx = db.transaction((input: CertificateInput): CertificateDto => {
  const year = extractYear(input.startDate);
  const prefix = `COR-${year}-`;

  const existingRows = db
    .prepare(`SELECT certificate_id FROM certificates WHERE certificate_id LIKE ?`)
    .all(`${prefix}%`) as Array<{ certificate_id: string }>;

  const existingSet = new Set(existingRows.map((r) => r.certificate_id.toUpperCase()));
  let maxSeq = 0;

  for (const id of existingSet) {
    const suffix = id.slice(prefix.length);
    if (/^\d+$/.test(suffix)) {
      const seq = Number.parseInt(suffix, 10);
      if (seq > maxSeq) {
        maxSeq = seq;
      }
    }
  }

  let nextSeq = maxSeq + 1;
  let certificateId = `${prefix}${String(nextSeq).padStart(3, '0')}`;
  while (existingSet.has(certificateId)) {
    nextSeq += 1;
    certificateId = `${prefix}${String(nextSeq).padStart(3, '0')}`;
  }

  const now = new Date().toISOString();
  const insertStmt = db.prepare(`
    INSERT INTO certificates (
      certificate_id,
      certificate_type,
      student_name,
      course_name,
      category,
      company_name,
      start_date,
      end_date,
      duration,
      status,
      revoked_at,
      revocation_reason,
      created_at,
      updated_at
    ) VALUES (
      @certificate_id,
      @certificate_type,
      @student_name,
      @course_name,
      @category,
      @company_name,
      @start_date,
      @end_date,
      @duration,
      'ACTIVE',
      NULL,
      NULL,
      @now,
      @now
    )
  `);

  insertStmt.run({
    certificate_id: certificateId,
    certificate_type: input.certificateType || 'Internship Certificate',
    student_name: input.studentName,
    course_name: input.courseName,
    category: input.category,
    company_name: input.companyName,
    start_date: input.startDate,
    end_date: input.endDate,
    duration: input.duration,
    now,
  });

  const created = db
    .prepare(`SELECT * FROM certificates WHERE certificate_id = ?`)
    .get(certificateId) as CertificateRow;
  return rowToDto(created);
});

export function createCertificate(input: CertificateInput): CertificateDto {
  return createCertificateTx(input);
}

export function updateCertificate(
  rawId: string,
  input: CertificateInput
): CertificateDto | null {
  const cleanId = normalizeCertificateId(rawId);
  const now = new Date().toISOString();

  const updateStmt = db.prepare(`
    UPDATE certificates
    SET
      certificate_type = @certificate_type,
      student_name = @student_name,
      course_name = @course_name,
      category = @category,
      company_name = @company_name,
      start_date = @start_date,
      end_date = @end_date,
      duration = @duration,
      updated_at = @now
    WHERE certificate_id = @certificate_id
  `);

  const result = updateStmt.run({
    certificate_id: cleanId,
    certificate_type: input.certificateType || 'Internship Certificate',
    student_name: input.studentName,
    course_name: input.courseName,
    category: input.category,
    company_name: input.companyName,
    start_date: input.startDate,
    end_date: input.endDate,
    duration: input.duration,
    now,
  });

  if (result.changes === 0) {
    return null;
  }

  return getCertificateRecordById(cleanId);
}

export function revokeCertificate(
  rawId: string,
  reason?: string
): CertificateDto | null {
  const cleanId = normalizeCertificateId(rawId);
  const now = new Date().toISOString();
  const cleanReason = reason?.trim() ? reason.trim().slice(0, 240) : null;

  const stmt = db.prepare(`
    UPDATE certificates
    SET
      status = 'REVOKED',
      revoked_at = @now,
      revocation_reason = @reason,
      updated_at = @now
    WHERE certificate_id = @certificate_id
  `);

  const result = stmt.run({
    certificate_id: cleanId,
    now,
    reason: cleanReason,
  });

  if (result.changes === 0) {
    return null;
  }

  return getCertificateRecordById(cleanId);
}

export function reinstateCertificate(rawId: string): CertificateDto | null {
  const cleanId = normalizeCertificateId(rawId);
  const now = new Date().toISOString();

  const stmt = db.prepare(`
    UPDATE certificates
    SET
      status = 'ACTIVE',
      revoked_at = NULL,
      revocation_reason = NULL,
      updated_at = @now
    WHERE certificate_id = @certificate_id
  `);

  const result = stmt.run({
    certificate_id: cleanId,
    now,
  });

  if (result.changes === 0) {
    return null;
  }

  return getCertificateRecordById(cleanId);
}

// ============================================================================
// Administrator Authentication & Session Storage
// ============================================================================

function getEnvAdminPasscode(): string | null {
  const val = process.env.ADMIN_PASSCODE;
  if (!val || val.trim().length === 0) {
    return null;
  }
  return val.trim();
}

function hashPasscode(passcode: string, saltHex: string): string {
  const derived = crypto.scryptSync(passcode, saltHex, 64);
  return derived.toString('hex');
}

function hashSessionToken(token: string): string {
  return crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(token)
    .digest('hex');
}

export function getAdminConfigStatus(): {
  configured: boolean;
  source: 'env' | 'db' | 'unclaimed';
} {
  if (getEnvAdminPasscode()) {
    return { configured: true, source: 'env' };
  }
  const row = db
    .prepare(`SELECT id FROM admin_config WHERE id = 1`)
    .get() as { id: number } | undefined;
  if (row) {
    return { configured: true, source: 'db' };
  }
  return { configured: false, source: 'unclaimed' };
}

export function claimFirstRunAdminPasscode(passcode: string): boolean {
  // Configured environment passcode always overrides and locks first-run setup.
  if (getEnvAdminPasscode()) {
    return false;
  }
  const saltHex = crypto.randomBytes(16).toString('hex');
  const passcodeHash = hashPasscode(passcode, saltHex);
  const now = new Date().toISOString();

  const stmt = db.prepare(`
    INSERT OR IGNORE INTO admin_config (id, passcode_hash, passcode_salt, created_at)
    VALUES (1, @passcode_hash, @passcode_salt, @now)
  `);

  const result = stmt.run({
    passcode_hash: passcodeHash,
    passcode_salt: saltHex,
    now,
  });

  return result.changes === 1;
}

export function verifyAdminPasscode(candidate: string): boolean {
  const envPasscode = getEnvAdminPasscode();
  if (envPasscode !== null) {
    const expectedHash = crypto.createHash('sha256').update(envPasscode).digest();
    const actualHash = crypto.createHash('sha256').update(candidate).digest();
    return crypto.timingSafeEqual(expectedHash, actualHash);
  }

  const row = db
    .prepare(`SELECT passcode_hash, passcode_salt FROM admin_config WHERE id = 1`)
    .get() as { passcode_hash: string; passcode_salt: string } | undefined;

  if (!row) {
    return false;
  }

  const expected = Buffer.from(row.passcode_hash, 'hex');
  const actual = Buffer.from(hashPasscode(candidate, row.passcode_salt), 'hex');
  if (expected.length !== actual.length) {
    return false;
  }
  return crypto.timingSafeEqual(expected, actual);
}

export function createAdminSession(): { token: string; expiresAt: number } {
  const nowMs = Date.now();
  db.prepare(`DELETE FROM admin_sessions WHERE expires_at <= ?`).run(nowMs);

  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = nowMs + SESSION_TTL_MS;

  db.prepare(`
    INSERT INTO admin_sessions (token_hash, created_at, expires_at)
    VALUES (@token_hash, @created_at, @expires_at)
  `).run({
    token_hash: tokenHash,
    created_at: new Date(nowMs).toISOString(),
    expires_at: expiresAt,
  });

  return { token: rawToken, expiresAt };
}

export function validateAdminSession(rawToken: string | undefined | null): boolean {
  if (!rawToken || rawToken.length < 20) {
    return false;
  }
  const tokenHash = hashSessionToken(rawToken);
  const row = db
    .prepare(`SELECT expires_at FROM admin_sessions WHERE token_hash = ?`)
    .get(tokenHash) as { expires_at: number } | undefined;

  if (!row) {
    return false;
  }
  if (row.expires_at <= Date.now()) {
    db.prepare(`DELETE FROM admin_sessions WHERE token_hash = ?`).run(tokenHash);
    return false;
  }
  return true;
}

export function revokeAdminSession(rawToken: string | undefined | null): void {
  if (!rawToken) {
    return;
  }
  const tokenHash = hashSessionToken(rawToken);
  db.prepare(`DELETE FROM admin_sessions WHERE token_hash = ?`).run(tokenHash);
}

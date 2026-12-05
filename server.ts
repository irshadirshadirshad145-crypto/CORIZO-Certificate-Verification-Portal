import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import {
  claimFirstRunAdminPasscode,
  createAdminSession,
  createCertificate,
  getAdminConfigStatus,
  getCertificateRecordById,
  listCertificatesForAdmin,
  normalizeCertificateId,
  reinstateCertificate,
  revokeAdminSession,
  revokeCertificate,
  updateCertificate,
  validateAdminSession,
  verifyAdminPasscode,
} from './server/db.ts';
import type { CertificateInput, CertificateStatus } from './server/db.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));

// Baseline security headers (without X-Frame-Options so iframe preview works cleanly)
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Prevent caching of sensitive API responses
app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  next();
});

// Simple sliding-window rate limiter for administrator auth routes
const authAttempts = new Map<string, { count: number; resetAt: number }>();
const AUTH_WINDOW_MS = 15 * 60 * 1000;
const AUTH_MAX_ATTEMPTS = 20;

function authRateLimit(req: Request, res: Response, next: NextFunction) {
  const clientKey = req.ip || 'unknown';
  const now = Date.now();
  const record = authAttempts.get(clientKey);

  if (!record || record.resetAt <= now) {
    authAttempts.set(clientKey, { count: 1, resetAt: now + AUTH_WINDOW_MS });
    next();
    return;
  }

  if (record.count >= AUTH_MAX_ATTEMPTS) {
    res.status(429).json({
      error: 'Too many authentication attempts. Please wait a few minutes and try again.',
    });
    return;
  }

  record.count += 1;
  next();
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!validateAdminSession(token)) {
    res.status(401).json({ error: 'Administrator authentication required.' });
    return;
  }
  next();
}

function sanitizeString(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLength);
}

function validateCertificatePayload(
  body: Record<string, unknown>
): { valid: true; data: CertificateInput } | { valid: false; error: string } {
  const studentName = sanitizeString(body.studentName, 120);
  const courseName = sanitizeString(body.courseName, 140);
  const category = sanitizeString(body.category, 80);
  const duration = sanitizeString(body.duration, 60);
  const companyName = sanitizeString(body.companyName, 100);
  const startDate = sanitizeString(body.startDate, 40);
  const endDate = sanitizeString(body.endDate, 40);
  const certificateType = sanitizeString(body.certificateType, 80) || 'Internship Certificate';

  if (!studentName || studentName.length < 2) {
    return { valid: false, error: 'Student Name is required (at least 2 characters).' };
  }
  if (!courseName || courseName.length < 2) {
    return { valid: false, error: 'Course Name is required.' };
  }
  if (!category || category.length < 2) {
    return { valid: false, error: 'Category is required.' };
  }
  if (!companyName || companyName.length < 2) {
    return { valid: false, error: 'Company Name is required.' };
  }
  if (!startDate) {
    return { valid: false, error: 'Start Date is required.' };
  }
  if (!endDate) {
    return { valid: false, error: 'End Date is required.' };
  }
  if (!duration) {
    return { valid: false, error: 'Internship Duration is required.' };
  }

  const parsedStart = Date.parse(startDate);
  const parsedEnd = Date.parse(endDate);
  if (!Number.isNaN(parsedStart) && !Number.isNaN(parsedEnd) && parsedEnd < parsedStart) {
    return { valid: false, error: 'End Date cannot be earlier than Start Date.' };
  }

  return {
    valid: true,
    data: {
      studentName,
      courseName,
      category,
      duration,
      companyName,
      startDate,
      endDate,
      certificateType,
    },
  };
}

// ============================================================================
// PUBLIC VERIFICATION API (Single-ID lookup ONLY; never lists student records)
// ============================================================================
app.get('/api/verify/:certificateId', (req: Request, res: Response) => {
  const rawId = String(req.params.certificateId || '');
  const queriedId = normalizeCertificateId(rawId);

  if (!queriedId || queriedId.length > 64) {
    res.status(400).json({ status: 'invalid', queriedId: '' });
    return;
  }

  const record = getCertificateRecordById(queriedId);
  if (!record) {
    res.json({
      status: 'invalid',
      queriedId,
    });
    return;
  }

  // Never show VERIFIED or expose student information for revoked certificates
  if (record.status === 'REVOKED') {
    res.json({
      status: 'revoked',
      queriedId: record.certificateId,
    });
    return;
  }

  res.json({
    status: 'verified',
    certificate: {
      certificateId: record.certificateId,
      certificateType: record.certificateType,
      studentName: record.studentName,
      courseName: record.courseName,
      category: record.category,
      companyName: record.companyName,
      startDate: record.startDate,
      endDate: record.endDate,
      duration: record.duration,
    },
  });
});

// ============================================================================
// PRIVATE ADMINISTRATOR AUTHENTICATION API
// ============================================================================
app.get('/api/admin/auth/status', (req: Request, res: Response) => {
  const config = getAdminConfigStatus();
  const token = extractBearerToken(req);
  const authenticated = validateAdminSession(token);
  res.json({
    configured: config.configured,
    source: config.source,
    authenticated,
  });
});

app.post('/api/admin/auth/setup', authRateLimit, (req: Request, res: Response) => {
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';

  if (passcode.length < 8 || passcode.length > 128) {
    res.status(400).json({
      error: 'Administrator password must be between 8 and 128 characters.',
    });
    return;
  }

  const claimed = claimFirstRunAdminPasscode(passcode);
  if (!claimed) {
    res.status(403).json({
      error: 'Administrator password is already configured. Please sign in instead.',
    });
    return;
  }

  const session = createAdminSession();
  res.status(201).json({
    token: session.token,
    expiresAt: session.expiresAt,
  });
});

app.post('/api/admin/auth/login', authRateLimit, (req: Request, res: Response) => {
  const config = getAdminConfigStatus();
  if (!config.configured) {
    res.status(409).json({
      error: 'Administrator access has not been initialized yet.',
    });
    return;
  }

  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
  if (!passcode || !verifyAdminPasscode(passcode)) {
    res.status(401).json({ error: 'Invalid administrator password.' });
    return;
  }

  const session = createAdminSession();
  res.json({
    token: session.token,
    expiresAt: session.expiresAt,
  });
});

app.post('/api/admin/auth/logout', (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  revokeAdminSession(token);
  res.json({ ok: true });
});

// ============================================================================
// PROTECTED ADMINISTRATOR CERTIFICATE MANAGEMENT API
// ============================================================================
app.get('/api/admin/certificates', requireAdminAuth, (req: Request, res: Response) => {
  const search = typeof req.query.search === 'string' ? req.query.search.slice(0, 120) : '';
  const rawStatus = typeof req.query.status === 'string' ? req.query.status.toUpperCase() : 'ALL';
  const status: 'ALL' | CertificateStatus =
    rawStatus === 'ACTIVE' || rawStatus === 'REVOKED' ? rawStatus : 'ALL';

  const certificates = listCertificatesForAdmin({ search, status });
  res.json({ certificates });
});

app.post('/api/admin/certificates', requireAdminAuth, (req: Request, res: Response) => {
  const validation = validateCertificatePayload((req.body ?? {}) as Record<string, unknown>);
  if (!validation.valid) {
    res.status(400).json({ error: validation.error });
    return;
  }

  const created = createCertificate(validation.data);
  res.status(201).json({ certificate: created });
});

app.put(
  '/api/admin/certificates/:certificateId',
  requireAdminAuth,
  (req: Request, res: Response) => {
    const validation = validateCertificatePayload((req.body ?? {}) as Record<string, unknown>);
    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const updated = updateCertificate(String(req.params.certificateId || ''), validation.data);
    if (!updated) {
      res.status(404).json({ error: 'Certificate not found.' });
      return;
    }

    res.json({ certificate: updated });
  }
);

app.post(
  '/api/admin/certificates/:certificateId/revoke',
  requireAdminAuth,
  (req: Request, res: Response) => {
    const reason =
      typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 240) : undefined;
    const revoked = revokeCertificate(String(req.params.certificateId || ''), reason);
    if (!revoked) {
      res.status(404).json({ error: 'Certificate not found.' });
      return;
    }
    res.json({ certificate: revoked });
  }
);

app.post(
  '/api/admin/certificates/:certificateId/reinstate',
  requireAdminAuth,
  (req: Request, res: Response) => {
    const reinstated = reinstateCertificate(String(req.params.certificateId || ''));
    if (!reinstated) {
      res.status(404).json({ error: 'Certificate not found.' });
      return;
    }
    res.json({ certificate: reinstated });
  }
);

// Explicit JSON 404 for unknown API routes
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'Endpoint not found.' });
});

// ============================================================================
// FRONTEND SERVING (Vite dev middleware or built dist/)
// ============================================================================
async function startServer() {
  const distDir = path.resolve(process.cwd(), 'dist');

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CORIZO Certificate Verification Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CORIZO server:', err);
  process.exit(1);
});

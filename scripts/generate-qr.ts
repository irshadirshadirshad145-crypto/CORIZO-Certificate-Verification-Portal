import fs from 'node:fs';
import path from 'node:path';
import QRCode from 'qrcode';
import { BASE_URL } from '../src/config';
import type { CertificateRecord } from '../src/types/certificate';

const CERTIFICATES_FILE = path.resolve(process.cwd(), 'src/data/certificates.json');
const OUTPUT_DIR = path.resolve(process.cwd(), 'qr-codes');

interface CliOptions {
  domain: string;
  id?: string;
  add: boolean;
  student?: string;
  course?: string;
  category: string;
  company: string;
  type: string;
  start?: string;
  end?: string;
  duration?: string;
  help: boolean;
}

function parseArgs(argv: string[]): CliOptions {
  const defaultDomain =
    BASE_URL.trim() ||
    (process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL'
      ? process.env.APP_URL
      : 'http://localhost:3000');

  const options: CliOptions = {
    domain: defaultDomain,
    add: false,
    category: 'INTERNSHIP',
    company: 'CORIZO',
    type: 'Internship Certificate',
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];

    switch (arg) {
      case '--help':
      case '-h':
        options.help = true;
        break;
      case '--domain':
        if (next) {
          options.domain = next;
          i += 1;
        }
        break;
      case '--id':
        if (next) {
          options.id = next.trim().toUpperCase();
          i += 1;
        }
        break;
      case '--add':
        options.add = true;
        break;
      case '--student':
        if (next) {
          options.student = next.trim();
          i += 1;
        }
        break;
      case '--course':
        if (next) {
          options.course = next.trim();
          i += 1;
        }
        break;
      case '--category':
        if (next) {
          options.category = next.trim();
          i += 1;
        }
        break;
      case '--company':
        if (next) {
          options.company = next.trim();
          i += 1;
        }
        break;
      case '--type':
        if (next) {
          options.type = next.trim();
          i += 1;
        }
        break;
      case '--start':
        if (next) {
          options.start = next.trim();
          i += 1;
        }
        break;
      case '--end':
        if (next) {
          options.end = next.trim();
          i += 1;
        }
        break;
      case '--duration':
        if (next) {
          options.duration = next.trim();
          i += 1;
        }
        break;
      default:
        break;
    }
  }

  return options;
}

function normalizeId(rawId: string): string {
  return rawId.trim().toUpperCase();
}

function calculateInclusiveDuration(startDate: string, endDate: string): string {
  const start = Date.parse(startDate);
  const end = Date.parse(endDate);
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) {
    throw new Error(`Invalid date range: "${startDate}" to "${endDate}".`);
  }
  const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
  return diffDays === 1 ? '1 Day' : `${diffDays} Days`;
}

function generateUniqueId(records: CertificateRecord[], year: number): string {
  const existing = new Set(records.map((r) => normalizeId(r.certificateId)));
  const prefix = `COR-${year}-`;

  let maxSeq = 0;
  for (const id of existing) {
    if (id.startsWith(prefix)) {
      const parsed = Number.parseInt(id.slice(prefix.length), 10);
      if (Number.isFinite(parsed) && parsed > maxSeq) {
        maxSeq = parsed;
      }
    }
  }

  let nextSeq = maxSeq + 1;
  let candidate = `${prefix}${String(nextSeq).padStart(3, '0')}`;
  while (existing.has(candidate)) {
    nextSeq += 1;
    candidate = `${prefix}${String(nextSeq).padStart(3, '0')}`;
  }

  return candidate;
}

function loadAndValidateRegistry(): CertificateRecord[] {
  if (!fs.existsSync(CERTIFICATES_FILE)) {
    throw new Error(`Certificate registry not found at ${CERTIFICATES_FILE}`);
  }

  const parsed = JSON.parse(fs.readFileSync(CERTIFICATES_FILE, 'utf-8')) as CertificateRecord[];
  if (!Array.isArray(parsed)) {
    throw new Error('Certificate registry JSON must be an array.');
  }

  const seen = new Set<string>();
  for (const record of parsed) {
    const id = normalizeId(record.certificateId);
    if (!id) {
      throw new Error('Encountered a certificate record with an empty certificateId.');
    }
    if (seen.has(id)) {
      throw new Error(`Duplicate Certificate ID detected in registry: ${id}`);
    }
    seen.add(id);
  }

  return parsed;
}

async function writeQrPng(certificate: CertificateRecord, domain: string): Promise<string> {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const cleanDomain = domain.replace(/\/+$/, '');
  const cleanId = normalizeId(certificate.certificateId);
  const safeFileToken = cleanId.replace(/[^A-Z0-9_-]/g, '');
  if (!safeFileToken) {
    throw new Error(`Invalid certificate ID for filename: "${cleanId}"`);
  }

  const outputPath = path.resolve(OUTPUT_DIR, `CORIZO-QR-${safeFileToken}.png`);
  if (!outputPath.startsWith(OUTPUT_DIR + path.sep)) {
    throw new Error('Refusing to write QR code outside qr-codes directory.');
  }

  const verificationUrl = `${cleanDomain}/verify/${encodeURIComponent(cleanId)}`;

  await QRCode.toFile(outputPath, verificationUrl, {
    type: 'png',
    width: 1024,
    margin: 4,
    errorCorrectionLevel: 'H',
    color: {
      dark: '#111827',
      light: '#FFFFFF',
    },
  });

  console.log(`Generated QR PNG: ${path.relative(process.cwd(), outputPath)}`);
  console.log(`  Certificate ID : ${cleanId}`);
  console.log(`  Student Name   : ${certificate.studentName}`);
  console.log(`  Verification   : ${verificationUrl}`);

  return outputPath;
}

function printHelp() {
  console.log(`
CORIZO Local QR Code Generator Utility

Usage:
  npm run generate-qr -- [options]

Generate QR PNGs for all registered certificates in src/data/certificates.json:
  npm run generate-qr -- --domain https://your-vercel-domain.vercel.app

Generate QR PNG for a single registered Certificate ID:
  npm run generate-qr -- --id COR-2026-001 --domain https://your-vercel-domain.vercel.app

Register a new student certificate (auto-generates unique Certificate ID) and create its QR PNG:
  npm run generate-qr -- --add \\
    --student "JANE DOE" \\
    --course "DATA ANALYTICS" \\
    --start "15 October 2026" \\
    --end "1 November 2026" \\
    --domain https://your-vercel-domain.vercel.app
`);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  const records = loadAndValidateRegistry();

  if (options.add) {
    if (!options.student || !options.course || !options.start || !options.end) {
      throw new Error(
        'Missing required flags for --add. Required: --student, --course, --start, --end.'
      );
    }

    const startParsed = new Date(options.start);
    const year = Number.isNaN(startParsed.getTime())
      ? new Date().getFullYear()
      : startParsed.getFullYear();

    const uniqueId = generateUniqueId(records, year);
    const duration = options.duration ?? calculateInclusiveDuration(options.start, options.end);

    const newRecord: CertificateRecord = {
      certificateId: uniqueId,
      certificateType: options.type,
      studentName: options.student.toUpperCase(),
      courseName: options.course.toUpperCase(),
      category: options.category.toUpperCase(),
      companyName: options.company.toUpperCase(),
      startDate: options.start,
      endDate: options.end,
      duration,
      status: 'ACTIVE',
    };

    records.push(newRecord);
    fs.writeFileSync(CERTIFICATES_FILE, `${JSON.stringify(records, null, 2)}\n`, 'utf-8');
    console.log(`Registered new certificate ${uniqueId} in src/data/certificates.json`);

    await writeQrPng(newRecord, options.domain);
    return;
  }

  const targetRecords = options.id
    ? records.filter((r) => normalizeId(r.certificateId) === options.id)
    : records;

  if (targetRecords.length === 0) {
    throw new Error(
      options.id
        ? `Certificate ID "${options.id}" is not registered in src/data/certificates.json.`
        : 'No registered certificates found in src/data/certificates.json.'
    );
  }

  for (const record of targetRecords) {
    await writeQrPng(record, options.domain);
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Error: ${message}`);
  process.exit(1);
});

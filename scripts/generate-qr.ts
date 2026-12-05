import fs from 'node:fs';
import path from 'node:path';
import QRCode from 'qrcode';
import {
  createCertificate,
  getCertificateRecordById,
  listCertificatesForAdmin,
  normalizeCertificateId,
} from '../server/db.ts';
import type { CertificateDto } from '../server/db.ts';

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
    process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL'
      ? process.env.APP_URL
      : 'http://localhost:3000';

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
          options.id = normalizeCertificateId(next);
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

function calculateInclusiveDuration(startDate: string, endDate: string): string {
  const start = Date.parse(startDate);
  const end = Date.parse(endDate);
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) {
    throw new Error(`Invalid date range: "${startDate}" to "${endDate}".`);
  }
  const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
  return diffDays === 1 ? '1 Day' : `${diffDays} Days`;
}

async function writeQrPng(certificate: CertificateDto, domain: string): Promise<string> {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const cleanDomain = domain.replace(/\/+$/, '');
  const cleanId = normalizeCertificateId(certificate.certificateId);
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
  console.log(`  Status         : ${certificate.status}`);
  console.log(`  Verification   : ${verificationUrl}`);

  return outputPath;
}

function printHelp() {
  console.log(`
CORIZO Local QR Code Generator Utility (Database-Backed)

Usage:
  npm run generate-qr -- [options]

Generate QR PNGs for all active certificates in SQLite:
  npm run generate-qr -- --domain https://verify.corizo.in

Generate QR PNG for a single registered Certificate ID:
  npm run generate-qr -- --id COR-2026-001 --domain https://verify.corizo.in

Register a new student certificate into SQLite (auto-generates unique ID) and create its QR PNG:
  npm run generate-qr -- --add \\
    --student "JANE DOE" \\
    --course "DATA ANALYTICS" \\
    --start "15 October 2026" \\
    --end "1 November 2026" \\
    --domain https://verify.corizo.in
`);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  if (options.add) {
    if (!options.student || !options.course || !options.start || !options.end) {
      throw new Error(
        'Missing required flags for --add. Required: --student, --course, --start, --end.'
      );
    }

    const duration = options.duration ?? calculateInclusiveDuration(options.start, options.end);
    const created = createCertificate({
      studentName: options.student.toUpperCase(),
      courseName: options.course.toUpperCase(),
      category: options.category.toUpperCase(),
      companyName: options.company.toUpperCase(),
      certificateType: options.type,
      startDate: options.start,
      endDate: options.end,
      duration,
    });

    console.log(`Registered new certificate ${created.certificateId} in data/corizo.db`);
    await writeQrPng(created, options.domain);
    return;
  }

  if (options.id) {
    const record = getCertificateRecordById(options.id);
    if (!record) {
      throw new Error(`Certificate ID "${options.id}" is not registered in the database.`);
    }
    await writeQrPng(record, options.domain);
    return;
  }

  const activeRecords = listCertificatesForAdmin({ status: 'ACTIVE' });
  if (activeRecords.length === 0) {
    throw new Error('No active registered certificates found in data/corizo.db.');
  }

  for (const record of activeRecords) {
    await writeQrPng(record, options.domain);
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Error: ${message}`);
  process.exit(1);
});

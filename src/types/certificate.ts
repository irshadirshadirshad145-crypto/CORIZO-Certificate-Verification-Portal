export type CertificateStatus = 'ACTIVE' | 'REVOKED';

export interface CertificateRecord {
  certificateId: string;
  certificateType: string;
  studentName: string;
  courseName: string;
  category: string;
  companyName: string;
  startDate: string;
  endDate: string;
  duration: string;
  status?: CertificateStatus;
}

export type VerificationOutcome =
  | { status: 'idle' }
  | { status: 'loading'; queriedId: string }
  | { status: 'verified'; certificate: CertificateRecord; verificationUrl: string }
  | { status: 'revoked'; queriedId: string }
  | { status: 'invalid'; queriedId: string }
  | { status: 'error'; queriedId: string; message: string };

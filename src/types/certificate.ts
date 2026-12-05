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
}

export interface AdminCertificateRecord extends CertificateRecord {
  status: CertificateStatus;
  revokedAt: string | null;
  revocationReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CertificateFormPayload {
  studentName: string;
  courseName: string;
  category: string;
  duration: string;
  companyName: string;
  startDate: string;
  endDate: string;
  certificateType: string;
}

export type VerificationOutcome =
  | { status: 'idle' }
  | { status: 'loading'; queriedId: string }
  | { status: 'verified'; certificate: CertificateRecord; verificationUrl: string }
  | { status: 'revoked'; queriedId: string }
  | { status: 'invalid'; queriedId: string }
  | { status: 'error'; queriedId: string; message: string };

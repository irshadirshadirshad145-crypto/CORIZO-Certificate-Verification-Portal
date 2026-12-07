export type CertificateStatus = 'ACTIVE' | 'REVOKED';

export interface CertificateSignatory {
  name: string;
  title: string;
}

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
  description?: string;
  signatories?: CertificateSignatory[];
  status?: CertificateStatus;
}

export type VerificationOutcome =
  | { status: 'idle' }
  | { status: 'loading'; queriedId: string }
  | { status: 'verified'; certificate: CertificateRecord; verificationUrl: string }
  | { status: 'revoked'; queriedId: string }
  | { status: 'invalid'; queriedId: string }
  | { status: 'error'; queriedId: string; message: string };

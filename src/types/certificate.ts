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

export type VerificationOutcome =
  | { status: 'idle' }
  | { status: 'verified'; certificate: CertificateRecord; verificationUrl: string }
  | { status: 'invalid'; queriedId: string };

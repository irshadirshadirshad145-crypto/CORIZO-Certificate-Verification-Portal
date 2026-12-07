import { CheckCircle2, ShieldCheck } from 'lucide-react';
import type { CertificateRecord } from '../types/certificate';
import { CertificateQrPanel } from './CertificateQrPanel';
import { CorizoLogo } from './CorizoLogo';

interface VerifiedCertificateCardProps {
  certificate: CertificateRecord;
  verificationUrl: string;
}

export function VerifiedCertificateCard({
  certificate,
  verificationUrl,
}: VerifiedCertificateCardProps) {
  return (
    <section
      aria-label="Verified Certificate Details"
      className="bg-white border border-[#E6E1F4] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(24,19,42,0.04)]"
    >
      {/* VERIFICATION STATUS HEADER */}
      <div className="bg-[#F0FDF4] border-b border-[#BBF7D0] px-6 sm:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-[#DCFCE7] border border-[#86EFAC] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#166534]">Verification Status</p>
            <h1 className="text-lg sm:text-xl font-bold text-[#14532D] leading-snug">
              ✓ Valid Certificate Verified
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-[#166534]">
              This certificate has been verified against CORIZO&apos;s official certificate records.
            </p>
          </div>
        </div>

        <div
          role="status"
          aria-live="polite"
          className="inline-flex items-center gap-1.5 bg-[#16A34A] text-white text-xs font-bold tracking-wider px-4 py-2 rounded-md whitespace-nowrap shrink-0"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>VERIFIED</span>
        </div>
      </div>

      {/* MAIN TWO-COLUMN BODY: DETAILS + QR CODE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-8 divide-y divide-[#EFEBF8]">
          {/* STUDENT INFORMATION */}
          <div className="px-6 sm:px-8 py-6 sm:py-7 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xs font-semibold text-[#5B21B6] tracking-wide">
                Student Information
              </h2>
              <dl className="mt-3">
                <div>
                  <dt className="text-xs font-medium text-[#6E6587]">Student Name</dt>
                  <dd className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#18132A]">
                    {certificate.studentName}
                  </dd>
                </div>
              </dl>
            </div>
            <CorizoLogo variant="card" />
          </div>

          {/* CERTIFICATE INFORMATION */}
          <div className="px-6 sm:px-8 py-6 sm:py-7">
            <h2 className="text-xs font-semibold text-[#5B21B6] tracking-wide">
              Certificate Information
            </h2>
            <dl className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div>
                <dt className="text-xs font-medium text-[#6E6587]">Certificate ID</dt>
                <dd className="mt-1.5 font-mono text-sm sm:text-base font-semibold text-[#4C1D95] tabular-nums">
                  {certificate.certificateId}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-[#6E6587]">Certificate Type</dt>
                <dd className="mt-1.5 text-sm sm:text-base font-semibold text-[#18132A]">
                  {certificate.certificateType}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-[#6E6587]">Verification Status</dt>
                <dd className="mt-1.5 inline-flex items-center gap-1.5 text-sm sm:text-base font-semibold text-[#15803D]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Verified</span>
                </dd>
              </div>
            </dl>
          </div>

          {/* INTERNSHIP DETAILS */}
          <div className="px-6 sm:px-8 py-6 sm:py-7">
            <h2 className="text-xs font-semibold text-[#5B21B6] tracking-wide">
              Internship Details
            </h2>
            <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-6">
              <div>
                <dt className="text-xs font-medium text-[#6E6587]">Course Name</dt>
                <dd className="mt-1.5 text-sm sm:text-base font-semibold text-[#18132A]">
                  {certificate.courseName}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-[#6E6587]">Category</dt>
                <dd className="mt-1.5 text-sm sm:text-base font-semibold text-[#18132A]">
                  {certificate.category}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-[#6E6587]">Company Name</dt>
                <dd className="mt-1.5 text-sm sm:text-base font-bold text-[#4C1D95]">
                  {certificate.companyName}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-[#6E6587]">Internship Start Date</dt>
                <dd className="mt-1.5 text-sm sm:text-base font-medium text-[#18132A] tabular-nums">
                  {certificate.startDate}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-[#6E6587]">Internship End Date</dt>
                <dd className="mt-1.5 text-sm sm:text-base font-medium text-[#18132A] tabular-nums">
                  {certificate.endDate}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-[#6E6587]">Duration</dt>
                <dd className="mt-1.5 text-sm sm:text-base font-semibold text-[#18132A] tabular-nums">
                  {certificate.duration}
                </dd>
              </div>
            </dl>
          </div>

          {certificate.description && (
            <div className="px-6 sm:px-8 py-6 sm:py-7">
              <h2 className="text-xs font-semibold text-[#5B21B6] tracking-wide">
                Certificate Description
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-[#3D3654] leading-relaxed max-w-2xl">
                {certificate.description}
              </p>
            </div>
          )}

          {certificate.signatories && certificate.signatories.length > 0 && (
            <div className="px-6 sm:px-8 py-6 sm:py-7">
              <h2 className="text-xs font-semibold text-[#5B21B6] tracking-wide">
                Authorized Signatories
              </h2>
              <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-6">
                {certificate.signatories.map((signatory) => (
                  <div key={`${signatory.name}-${signatory.title}`}>
                    <dt className="text-sm sm:text-base font-bold text-[#18132A]">
                      {signatory.name}
                    </dt>
                    <dd className="mt-0.5 text-xs sm:text-sm font-medium text-[#6E6587]">
                      {signatory.title}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>

        {/* QR CODE PANEL */}
        <div className="lg:col-span-4 flex flex-col">
          <CertificateQrPanel
            certificateId={certificate.certificateId}
            verificationUrl={verificationUrl}
          />
        </div>
      </div>
    </section>
  );
}

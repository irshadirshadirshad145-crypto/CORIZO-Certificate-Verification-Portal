import { AlertTriangle, RotateCcw, ShieldX } from 'lucide-react';

interface InvalidCertificateCardProps {
  queriedId: string;
  reason?: 'invalid' | 'revoked';
  onTryAgain: () => void;
}

export function InvalidCertificateCard({
  queriedId,
  reason = 'invalid',
  onTryAgain,
}: InvalidCertificateCardProps) {
  const isRevoked = reason === 'revoked';

  return (
    <section
      aria-label={isRevoked ? 'Revoked Certificate Notice' : 'Invalid Certificate Notice'}
      className="bg-white border border-[#FECACA] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(24,19,42,0.04)]"
    >
      {/* RED WARNING HEADER */}
      <div className="bg-[#FEF2F2] border-b border-[#FECACA] px-6 sm:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-[#FEE2E2] border border-[#FCA5A5] flex items-center justify-center shrink-0">
            <ShieldX className="w-5 h-5 text-[#B91C1C]" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#991B1B]">Verification Status</p>
            <h1 className="text-lg sm:text-xl font-bold text-[#7F1D1D] leading-snug">
              {isRevoked ? 'CERTIFICATE REVOKED' : 'INVALID CERTIFICATE'}
            </h1>
          </div>
        </div>

        <div
          role="alert"
          aria-live="assertive"
          className="inline-flex items-center gap-1.5 bg-[#DC2626] text-white text-xs font-bold tracking-wider px-4 py-2 rounded-md whitespace-nowrap shrink-0"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{isRevoked ? 'REVOKED · INVALID' : 'INVALID CERTIFICATE'}</span>
        </div>
      </div>

      {/* CLEAR EXPLANATION WITHOUT FAKE OR STUDENT DETAILS */}
      <div className="px-6 sm:px-8 py-7 sm:py-8 space-y-6">
        <div className="space-y-2 max-w-2xl">
          <h2 className="text-base font-bold text-[#18132A]">
            {isRevoked
              ? 'This certificate has been revoked and is no longer valid'
              : 'Certificate record not found'}
          </h2>
          <p className="text-sm sm:text-base text-[#5A5270] leading-relaxed">
            {isRevoked
              ? 'An authorized CORIZO administrator has revoked this certificate. It is not valid for verification and its details are withheld.'
              : 'The Certificate ID below does not match any active record in the official CORIZO certificate database. Verify that the ID matches the code printed on the certificate or re-scan the certificate QR code.'}
          </p>
        </div>

        <div className="border-t border-b border-[#EFEBF8] py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#6E6587]">Certificate ID Checked</p>
            <p className="mt-1 font-mono text-base font-semibold text-[#B91C1C] tabular-nums break-all">
              {queriedId}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#6E6587]">Registry Result</p>
            <p className="mt-1 text-sm font-semibold text-[#991B1B]">
              {isRevoked ? 'Revoked by Administrator' : 'Unregistered / Not Found'}
            </p>
          </div>
        </div>

        <div>
          <button
            type="button"
            onClick={onTryAgain}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#5B21B6] hover:bg-[#4C1D95] rounded-lg transition-colors whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B21B6] focus-visible:ring-offset-2"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Check Another Certificate ID</span>
          </button>
        </div>
      </div>
    </section>
  );
}

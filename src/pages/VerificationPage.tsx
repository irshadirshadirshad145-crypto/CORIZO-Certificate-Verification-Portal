import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, Loader2, Lock, QrCode, Search } from 'lucide-react';
import { Header } from '../components/Header';
import { VerifiedCertificateCard } from '../components/VerifiedCertificateCard';
import { InvalidCertificateCard } from '../components/InvalidCertificateCard';
import { buildVerificationUrl, normalizeCertificateId } from '../utils/certificates';
import type { CertificateRecord, VerificationOutcome } from '../types/certificate';

interface VerifyApiResponse {
  status: 'verified' | 'revoked' | 'invalid';
  queriedId?: string;
  certificate?: CertificateRecord;
}

export function VerificationPage() {
  const { certificateId: routeParamId } = useParams<{ certificateId?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const queryParamId = searchParams.get('id');

  // Canonicalize query-based links (?id=COR-2026-001) to /verify/:certificateId
  useEffect(() => {
    if (!routeParamId && queryParamId) {
      const normalized = normalizeCertificateId(queryParamId);
      if (normalized) {
        navigate(`/verify/${encodeURIComponent(normalized)}`, { replace: true });
      }
    }
  }, [routeParamId, queryParamId, navigate]);

  const activeRawId = routeParamId ?? queryParamId ?? '';
  const activeNormalizedId = useMemo(
    () => (activeRawId ? normalizeCertificateId(activeRawId) : ''),
    [activeRawId]
  );

  const [inputValue, setInputValue] = useState(activeNormalizedId);
  const [inputError, setInputError] = useState('');
  const [outcome, setOutcome] = useState<VerificationOutcome>(() =>
    activeNormalizedId ? { status: 'loading', queriedId: activeNormalizedId } : { status: 'idle' }
  );

  useEffect(() => {
    setInputValue(activeNormalizedId);
    setInputError('');
  }, [activeNormalizedId]);

  useEffect(() => {
    if (!activeNormalizedId) {
      setOutcome({ status: 'idle' });
      return;
    }

    const controller = new AbortController();
    setOutcome({ status: 'loading', queriedId: activeNormalizedId });

    fetch(`/api/verify/${encodeURIComponent(activeNormalizedId)}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error('Verification service unavailable. Please try again.');
        }
        return (await res.json()) as VerifyApiResponse;
      })
      .then((payload) => {
        if (payload.status === 'verified' && payload.certificate) {
          setOutcome({
            status: 'verified',
            certificate: payload.certificate,
            verificationUrl: buildVerificationUrl(payload.certificate.certificateId),
          });
        } else if (payload.status === 'revoked') {
          setOutcome({
            status: 'revoked',
            queriedId: payload.queriedId || activeNormalizedId,
          });
        } else {
          setOutcome({
            status: 'invalid',
            queriedId: payload.queriedId || activeNormalizedId,
          });
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setOutcome({
          status: 'error',
          queriedId: activeNormalizedId,
          message:
            err instanceof Error
              ? err.message
              : 'Unable to reach the verification registry. Please try again.',
        });
      });

    return () => controller.abort();
  }, [activeNormalizedId]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = normalizeCertificateId(inputValue);
    if (!cleaned) {
      setInputError('Please enter a Certificate ID to verify.');
      inputRef.current?.focus();
      return;
    }
    setInputError('');
    navigate(`/verify/${encodeURIComponent(cleaned)}`);
  };

  const handleResetLookup = () => {
    setInputValue('');
    setInputError('');
    navigate('/');
    window.setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
  };

  const handleVerifyRegisteredExample = () => {
    setInputError('');
    navigate('/verify/COR-2026-001');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7FC] text-[#18132A]">
      <Header
        hasActiveQuery={outcome.status !== 'idle'}
        onResetLookup={handleResetLookup}
      />

      <main className="flex-1 w-full max-w-[1120px] mx-auto px-5 sm:px-8 py-8 sm:py-12">
        {outcome.status === 'idle' ? (
          /* INITIAL VERIFICATION LOOKUP VIEW */
          <div className="bg-white border border-[#E6E1F4] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(24,19,42,0.04)]">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
              {/* LEFT: PRIMARY LOOKUP FORM */}
              <div
                id="certificate-lookup"
                className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center"
              >
                <p className="text-xs font-semibold text-[#5B21B6] tracking-wide">
                  CORIZO Official Credential Registry
                </p>
                <h1
                  className="mt-2.5 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#18132A] leading-[1.15]"
                  style={{ textWrap: 'balance' }}
                >
                  Verify a CORIZO Internship Certificate
                </h1>
                <p className="mt-4 text-base text-[#5A5270] leading-relaxed max-w-xl">
                  Scan the QR code printed on any CORIZO internship certificate to open its record automatically, or enter the Certificate ID below to confirm authenticity.
                </p>

                <form onSubmit={handleSubmit} className="mt-8 space-y-3" noValidate>
                  <label
                    htmlFor="certificate-id-input"
                    className="block text-sm font-semibold text-[#18132A]"
                  >
                    Certificate ID
                  </label>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <Search
                        className="w-4 h-4 text-[#7E7499] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        ref={inputRef}
                        id="certificate-id-input"
                        name="certificateId"
                        type="text"
                        value={inputValue}
                        onChange={(e) => {
                          setInputValue(e.target.value);
                          if (inputError) setInputError('');
                        }}
                        placeholder="e.g., COR-2026-001"
                        autoComplete="off"
                        spellCheck={false}
                        aria-invalid={Boolean(inputError)}
                        aria-describedby={inputError ? 'certificate-id-error' : 'certificate-id-hint'}
                        className="w-full h-12 pl-10 pr-4 bg-white border border-[#D4CCE8] hover:border-[#A78BFA] focus:border-[#5B21B6] rounded-lg font-mono text-sm text-[#18132A] placeholder:text-[#968DB0] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]/20 transition-colors"
                      />
                    </div>
                    <button
                      type="submit"
                      className="h-12 px-6 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#5B21B6] hover:bg-[#4C1D95] active:bg-[#3B0764] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B21B6] focus-visible:ring-offset-2"
                    >
                      <span>Verify Certificate</span>
                      <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </button>
                  </div>

                  {inputError ? (
                    <p
                      id="certificate-id-error"
                      role="alert"
                      className="text-xs font-medium text-[#B91C1C]"
                    >
                      {inputError}
                    </p>
                  ) : (
                    <div
                      id="certificate-id-hint"
                      className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6E6587]"
                    >
                      <span>Format: COR-YYYY-NNN</span>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={handleVerifyRegisteredExample}
                        className="font-mono font-semibold text-[#5B21B6] hover:text-[#4C1D95] hover:underline cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B21B6] rounded"
                      >
                        Check registered ID: COR-2026-001
                      </button>
                    </div>
                  )}
                </form>
              </div>

              {/* RIGHT: VERIFICATION PROCESS OVERVIEW */}
              <div className="lg:col-span-5 bg-[#FAF9FE] border-t lg:border-t-0 lg:border-l border-[#ECE8F6] p-6 sm:p-10 flex flex-col justify-between gap-8">
                <div className="space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#EDE9FE] flex items-center justify-center shrink-0">
                      <QrCode className="w-5 h-5 text-[#5B21B6]" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-[#18132A]">
                        How QR Verification Works
                      </h2>
                      <p className="text-xs text-[#6E6587]">
                        Direct validation for recruiters and students
                      </p>
                    </div>
                  </div>

                  <ol className="space-y-5 divide-y divide-[#ECE8F6]">
                    <li className="pt-0">
                      <p className="text-sm font-semibold text-[#18132A]">
                        01. Scan the Certificate QR Code
                      </p>
                      <p className="mt-1 text-sm text-[#5A5270] leading-relaxed">
                        Every registered CORIZO certificate carries a unique QR code linked directly to its verification URL.
                      </p>
                    </li>
                    <li className="pt-5">
                      <p className="text-sm font-semibold text-[#18132A]">
                        02. Live Database Verification
                      </p>
                      <p className="mt-1 text-sm text-[#5A5270] leading-relaxed">
                        The portal checks the exact Certificate ID against the secure CORIZO database without exposing other records.
                      </p>
                    </li>
                    <li className="pt-5">
                      <p className="text-sm font-semibold text-[#18132A]">
                        03. Confirm Authentic Details
                      </p>
                      <p className="mt-1 text-sm text-[#5A5270] leading-relaxed">
                        Active certificates display verified student and internship details; unregistered or revoked IDs are rejected.
                      </p>
                    </li>
                  </ol>
                </div>

                <p className="text-xs text-[#6E6587] border-t border-[#ECE8F6] pt-5 leading-relaxed">
                  Only active certificates registered under an official CORIZO Certificate ID display a verified status.
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* ACTIVE VERIFICATION RESULT VIEW */
          <div className="space-y-6">
            {/* COMPACT QUICK LOOKUP BAR */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="bg-white border border-[#E6E1F4] rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3 print:hidden"
            >
              <label
                htmlFor="quick-certificate-id-input"
                className="text-xs font-semibold text-[#5A5270] whitespace-nowrap shrink-0"
              >
                Certificate ID Lookup
              </label>
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-[#7E7499] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  ref={inputRef}
                  id="quick-certificate-id-input"
                  name="certificateId"
                  type="text"
                  value={inputValue}
                  onChange={(e) => {
                    setInputValue(e.target.value);
                    if (inputError) setInputError('');
                  }}
                  placeholder="Enter Certificate ID (e.g., COR-2026-001)"
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full h-10 pl-10 pr-4 bg-[#FAF9FE] border border-[#D4CCE8] focus:bg-white focus:border-[#5B21B6] rounded-lg font-mono text-sm text-[#18132A] placeholder:text-[#968DB0] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]/20 transition-colors"
                />
              </div>
              <button
                type="submit"
                className="h-10 px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#5B21B6] hover:bg-[#4C1D95] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B21B6] focus-visible:ring-offset-2"
              >
                <span>Verify</span>
              </button>
            </form>

            {inputError && (
              <p role="alert" className="text-xs font-medium text-[#B91C1C] -mt-3 px-1">
                {inputError}
              </p>
            )}

            {outcome.status === 'loading' && (
              <section
                aria-busy="true"
                className="bg-white border border-[#E6E1F4] rounded-xl p-10 flex flex-col items-center justify-center text-center gap-3"
              >
                <Loader2 className="w-6 h-6 text-[#5B21B6] animate-spin" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-[#18132A]">
                    Verifying Certificate Record
                  </p>
                  <p className="mt-1 font-mono text-xs text-[#6E6587] tabular-nums">
                    Checking {outcome.queriedId} against CORIZO database…
                  </p>
                </div>
              </section>
            )}

            {outcome.status === 'verified' && (
              <VerifiedCertificateCard
                certificate={outcome.certificate}
                verificationUrl={outcome.verificationUrl}
              />
            )}

            {outcome.status === 'revoked' && (
              <InvalidCertificateCard
                queriedId={outcome.queriedId}
                reason="revoked"
                onTryAgain={handleResetLookup}
              />
            )}

            {outcome.status === 'invalid' && (
              <InvalidCertificateCard
                queriedId={outcome.queriedId}
                reason="invalid"
                onTryAgain={handleResetLookup}
              />
            )}

            {outcome.status === 'error' && (
              <section
                role="alert"
                className="bg-white border border-[#FECACA] rounded-xl p-6 sm:p-8 flex items-start gap-3.5"
              >
                <AlertCircle className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-2">
                  <h2 className="text-base font-bold text-[#7F1D1D]">
                    Unable to Complete Verification
                  </h2>
                  <p className="text-sm text-[#5A5270]">{outcome.message}</p>
                  <button
                    type="button"
                    onClick={() => navigate(`/verify/${encodeURIComponent(outcome.queriedId)}`)}
                    className="mt-2 inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-[#5B21B6] hover:bg-[#4C1D95] rounded-lg transition-colors cursor-pointer"
                  >
                    Retry Verification
                  </button>
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-[#E6E1F4] bg-white mt-auto print:hidden">
        <div className="max-w-[1120px] mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#6E6587]">
          <p className="font-medium text-[#4A4260]">
            © {new Date().getFullYear()} CORIZO. Certificate Verification Portal.
          </p>
          <div className="flex items-center gap-4">
            <span>Verify authenticity by comparing details with the issued certificate.</span>
            <span aria-hidden="true" className="text-[#D4CCE8]">·</span>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1 font-medium text-[#5A5270] hover:text-[#5B21B6] transition-colors whitespace-nowrap"
            >
              <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span>Admin Access</span>
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

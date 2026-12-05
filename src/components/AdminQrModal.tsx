import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeCanvas } from 'qrcode.react';
import { AlertTriangle, Check, Copy, Download, ExternalLink, X } from 'lucide-react';
import type { AdminCertificateRecord } from '../types/certificate';
import { buildVerificationUrl } from '../utils/certificates';

interface AdminQrModalProps {
  certificate: AdminCertificateRecord;
  justCreated?: boolean;
  onClose: () => void;
}

export function AdminQrModal({
  certificate,
  justCreated = false,
  onClose,
}: AdminQrModalProps) {
  const highResRef = useRef<HTMLDivElement>(null);
  const [downloaded, setDownloaded] = useState(false);
  const [copied, setCopied] = useState(false);

  const verificationUrl = buildVerificationUrl(certificate.certificateId);
  const isRevoked = certificate.status === 'REVOKED';

  const handleDownloadPng = () => {
    const canvas = highResRef.current?.querySelector('canvas');
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png', 1.0);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `CORIZO-QR-${certificate.certificateId}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 2500);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(verificationUrl);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = verificationUrl;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      className="fixed inset-0 z-50 bg-[#18132A]/45 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
    >
      <div className="w-full max-w-lg bg-white border border-[#E6E1F4] rounded-xl shadow-lg overflow-hidden my-auto">
        <div className="px-6 py-5 border-b border-[#EFEBF8] flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#5B21B6]">
              {justCreated ? 'Certificate Registered Successfully' : 'Certificate Verification QR Code'}
            </p>
            <h2 id="qr-modal-title" className="mt-1 text-lg font-bold text-[#18132A]">
              {certificate.studentName}
            </h2>
            <p className="mt-0.5 font-mono text-xs font-semibold text-[#4C1D95] tabular-nums">
              {certificate.certificateId} · {certificate.courseName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR code dialog"
            className="p-2 text-[#6E6587] hover:text-[#18132A] hover:bg-[#F5F2FF] rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {isRevoked && (
            <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-4 py-3 flex items-start gap-2.5 text-xs text-[#991B1B]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" aria-hidden="true" />
              <p>
                This certificate is currently <strong>REVOKED</strong>. Scanning this QR code will show an invalid/revoked status on the public verification page.
              </p>
            </div>
          )}

          <div className="flex justify-center">
            <div className="bg-white p-4 rounded-xl border border-[#E6E1F4] inline-flex flex-col items-center">
              <QRCodeCanvas
                value={verificationUrl}
                size={212}
                level="H"
                includeMargin={true}
                bgColor="#FFFFFF"
                fgColor="#18132A"
              />
              <span className="mt-2 font-mono text-xs font-semibold text-[#4C1D95] tabular-nums">
                {certificate.certificateId}
              </span>
            </div>
          </div>

          {/* High-resolution 1024x1024 offscreen canvas for print-ready PNG download */}
          <div ref={highResRef} aria-hidden="true" className="sr-only pointer-events-none">
            <QRCodeCanvas
              value={verificationUrl}
              size={1024}
              level="H"
              includeMargin={true}
              bgColor="#FFFFFF"
              fgColor="#111827"
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#5A5270]">Verification URL</p>
            <div className="bg-[#FAF9FE] border border-[#E6E1F4] rounded-lg px-3.5 py-2.5 font-mono text-xs text-[#4C1D95] break-all">
              {verificationUrl}
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#5B21B6] hover:bg-[#4C1D95] rounded-lg transition-colors whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B21B6] focus-visible:ring-offset-2"
            >
              {downloaded ? (
                <>
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Downloaded PNG (1024×1024)</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Download QR Code (PNG)</span>
                </>
              )}
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#2E1065] bg-white hover:bg-[#F5F2FF] border border-[#DDD6FE] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#16A34A] shrink-0" aria-hidden="true" />
                    <span>URL Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Copy Verification URL</span>
                  </>
                )}
              </button>

              <Link
                to={`/verify/${encodeURIComponent(certificate.certificateId)}`}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#2E1065] bg-white hover:bg-[#F5F2FF] border border-[#DDD6FE] rounded-lg transition-colors whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Open Public Page</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

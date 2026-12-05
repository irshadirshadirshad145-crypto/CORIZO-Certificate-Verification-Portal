import { useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Check, Copy, Download, ExternalLink, Printer } from 'lucide-react';

interface CertificateQrPanelProps {
  certificateId: string;
  verificationUrl: string;
}

export function CertificateQrPanel({
  certificateId,
  verificationUrl,
}: CertificateQrPanelProps) {
  const highResContainerRef = useRef<HTMLDivElement>(null);
  const [downloadState, setDownloadState] = useState<'idle' | 'done' | 'error'>('idle');
  const [copyState, setCopyState] = useState<'idle' | 'copied'>('idle');

  const handleDownloadPng = () => {
    try {
      const canvas = highResContainerRef.current?.querySelector('canvas');
      if (!canvas) {
        setDownloadState('error');
        return;
      }

      const dataUrl = canvas.toDataURL('image/png', 1.0);
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `CORIZO-QR-${certificateId}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setDownloadState('done');
      window.setTimeout(() => setDownloadState('idle'), 2500);
    } catch {
      setDownloadState('error');
      window.setTimeout(() => setDownloadState('idle'), 3000);
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(verificationUrl);
      setCopyState('copied');
      window.setTimeout(() => setCopyState('idle'), 2200);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = verificationUrl;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopyState('copied');
      window.setTimeout(() => setCopyState('idle'), 2200);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <aside className="bg-[#FAF9FE] border-t lg:border-t-0 lg:border-l border-[#ECE8F6] p-6 sm:p-8 flex flex-col justify-between gap-6">
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-bold text-[#18132A]">Verification QR Code</h2>
          <p className="mt-1 text-sm text-[#5A5270] leading-relaxed">
            Scan this code with any mobile camera to open this official CORIZO verification record directly.
          </p>
        </div>

        {/* Visible QR Preview */}
        <div className="flex justify-center">
          <div className="bg-white p-4 rounded-xl border border-[#E6E1F4] inline-flex flex-col items-center">
            <QRCodeCanvas
              value={verificationUrl}
              size={192}
              level="H"
              includeMargin={true}
              bgColor="#FFFFFF"
              fgColor="#18132A"
              title={`Verification QR Code for ${certificateId}`}
            />
            <span className="mt-2 font-mono text-xs font-semibold text-[#4C1D95] tabular-nums">
              {certificateId}
            </span>
          </div>
        </div>

        {/* Offscreen High-Resolution (1024x1024) Canvas for Crisp Print-Ready PNG Export */}
        <div
          ref={highResContainerRef}
          aria-hidden="true"
          className="sr-only pointer-events-none select-none"
        >
          <QRCodeCanvas
            value={verificationUrl}
            size={1024}
            level="H"
            includeMargin={true}
            bgColor="#FFFFFF"
            fgColor="#111827"
          />
        </div>

        {/* Canonical Verification URL */}
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[#5A5270]">Direct Verification URL</p>
          <div className="bg-white border border-[#E6E1F4] rounded-lg px-3 py-2.5 flex items-start justify-between gap-2">
            <a
              href={verificationUrl}
              className="font-mono text-xs text-[#4C1D95] hover:underline break-all leading-relaxed"
            >
              {verificationUrl}
            </a>
            <ExternalLink className="w-3.5 h-3.5 text-[#7C3AED] shrink-0 mt-0.5" aria-hidden="true" />
          </div>
          {/\/\/(localhost|127\.0\.0\.1|ais-dev-|ais-pre-)/i.test(verificationUrl) && (
            <p className="text-[11px] text-[#92400E] leading-relaxed">
              Preview link detected. Deploy publicly or set <code className="font-mono font-semibold">BASE_URL</code> in <code className="font-mono">src/config.ts</code> before printing QR codes.
            </p>
          )}
        </div>
      </div>

      {/* Action Controls */}
      <div className="space-y-2.5 print:hidden">
        <button
          type="button"
          onClick={handleDownloadPng}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#5B21B6] hover:bg-[#4C1D95] active:bg-[#3B0764] rounded-lg transition-colors whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B21B6] focus-visible:ring-offset-2"
        >
          {downloadState === 'done' ? (
            <>
              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>QR Code Downloaded (PNG)</span>
            </>
          ) : (
            <>
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Download QR Code (PNG)</span>
            </>
          )}
        </button>

        {downloadState === 'error' && (
          <p role="alert" className="text-xs text-[#B91C1C] font-medium">
            Unable to generate PNG image. Please try again.
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleCopyUrl}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#2E1065] bg-white hover:bg-[#F5F2FF] border border-[#DDD6FE] rounded-lg transition-colors whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B21B6] focus-visible:ring-offset-2"
          >
            {copyState === 'copied' ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#16A34A] shrink-0" aria-hidden="true" />
                <span>Link Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Copy Link</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#2E1065] bg-white hover:bg-[#F5F2FF] border border-[#DDD6FE] rounded-lg transition-colors whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B21B6] focus-visible:ring-offset-2"
          >
            <Printer className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Print Record</span>
          </button>
        </div>

        <p className="text-[11px] text-[#6E6587] text-center">
          High-resolution 1024×1024 PNG · Error Correction Level H
        </p>
      </div>
    </aside>
  );
}

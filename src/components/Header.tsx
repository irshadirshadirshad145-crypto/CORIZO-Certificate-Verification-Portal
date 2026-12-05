import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { CorizoLogo } from './CorizoLogo';

interface HeaderProps {
  hasActiveQuery: boolean;
  onResetLookup: () => void;
}

export function Header({ hasActiveQuery, onResetLookup }: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-[#E6E1F4] print:static print:border-b print:bg-white">
      <div className="max-w-[1120px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        <Link
          to="/"
          onClick={onResetLookup}
          className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B21B6] focus-visible:ring-offset-2 rounded-md"
          aria-label="CORIZO Certificate Verification Portal Home"
        >
          <CorizoLogo />
        </Link>

        <div className="hidden sm:flex items-center text-sm font-medium text-[#5A5270] whitespace-nowrap shrink-0">
          Certificate Verification Portal
        </div>

        <div className="flex items-center shrink-0 print:hidden">
          {hasActiveQuery ? (
            <button
              type="button"
              onClick={onResetLookup}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#5B21B6] bg-[#F5F2FF] hover:bg-[#EDE9FE] border border-[#DDD6FE] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B21B6] focus-visible:ring-offset-2"
            >
              <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Verify Another</span>
            </button>
          ) : (
            <a
              href="#certificate-lookup"
              className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-[#5B21B6] hover:bg-[#4C1D95] rounded-lg transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B21B6] focus-visible:ring-offset-2"
            >
              Verify ID
            </a>
          )}
        </div>
      </div>
    </header>
  );
}

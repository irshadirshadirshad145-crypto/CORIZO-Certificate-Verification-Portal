import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { CorizoLogo } from './CorizoLogo';

interface HeaderProps {
  hasActiveQuery: boolean;
  onResetLookup: () => void;
}

export function Header({ hasActiveQuery, onResetLookup }: HeaderProps) {
  return (
    <header className="bg-white border-b border-[#E6E1F4] print:bg-white">
      <div className="h-1.5 bg-[#5B21B6]" aria-hidden="true" />
      <div className="max-w-[1120px] mx-auto px-5 sm:px-8 py-3 sm:py-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-3">
          {/* Left balancing spacer on desktop so logo stays optically centered */}
          <div className="hidden sm:flex items-center">
            <span className="text-xs font-semibold text-[#5A5270] whitespace-nowrap">
              Certificate Verification Portal
            </span>
          </div>

          {/* Center: Official CORIZO Logo on crisp white surface */}
          <div className="flex justify-center">
            <Link
              to="/"
              onClick={onResetLookup}
              className="inline-flex rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B21B6] focus-visible:ring-offset-2"
              aria-label="CORIZO Certificate Verification Portal Home"
            >
              <CorizoLogo variant="header" />
            </Link>
          </div>

          {/* Right: Contextual lookup button */}
          <div className="flex justify-center sm:justify-end print:hidden">
            {hasActiveQuery ? (
              <button
                type="button"
                onClick={onResetLookup}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-[#5B21B6] bg-[#F5F2FF] hover:bg-[#EDE9FE] border border-[#DDD6FE] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B21B6] focus-visible:ring-offset-2"
              >
                <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Verify Another</span>
              </button>
            ) : (
              <span className="sm:hidden text-xs font-semibold text-[#5A5270]">
                Certificate Verification Portal
              </span>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

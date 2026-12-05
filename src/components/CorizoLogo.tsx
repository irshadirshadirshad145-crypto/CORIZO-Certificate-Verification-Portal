import { useState } from 'react';

interface CorizoLogoProps {
  variant?: 'header' | 'card';
  className?: string;
}

export function CorizoLogo({ variant = 'header', className = '' }: CorizoLogoProps) {
  const [imageError, setImageError] = useState(false);

  if (imageError) {
    return (
      <span
        className={`inline-flex items-center justify-center bg-white rounded-xl px-4 py-2 font-extrabold tracking-tight text-[#4C1D95] whitespace-nowrap shrink-0 ${
          variant === 'header' ? 'text-2xl' : 'text-sm'
        } ${className}`}
      >
        CORIZO
      </span>
    );
  }

  if (variant === 'card') {
    return (
      <div
        className={`inline-flex items-center justify-center bg-white border border-[#E6E1F4] rounded-lg px-2.5 py-1.5 shrink-0 ${className}`}
      >
        <img
          src="/logo.png"
          alt="CORIZO - Empowering Tomorrow's Leaders"
          referrerPolicy="no-referrer"
          onError={() => setImageError(true)}
          className="h-11 sm:h-12 w-auto object-contain block"
        />
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center justify-center bg-white rounded-xl px-4 py-1.5 shrink-0 ${className}`}
    >
      <img
        src="/logo.png"
        alt="CORIZO - Empowering Tomorrow's Leaders"
        referrerPolicy="no-referrer"
        onError={() => setImageError(true)}
        className="h-[80px] md:h-[110px] w-auto object-contain block"
      />
    </div>
  );
}

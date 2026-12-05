interface CorizoLogoProps {
  className?: string;
}

export function CorizoLogo({ className = '' }: CorizoLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="8" fill="#5B21B6" />
        <path
          d="M21.2 11.4C19.9 10.1 18.1 9.3 16.1 9.3C12.2 9.3 9.1 12.3 9.1 16C9.1 19.7 12.2 22.7 16.1 22.7C18.1 22.7 19.9 21.9 21.2 20.6"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <circle cx="21.5" cy="16" r="2.2" fill="#DDD6FE" />
      </svg>
      <span className="text-xl font-extrabold tracking-tight text-[#18132A]">CORIZO</span>
    </span>
  );
}

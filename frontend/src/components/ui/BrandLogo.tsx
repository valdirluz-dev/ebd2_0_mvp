import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  onBrandBg?: boolean;
}

export function BrandLogo({ size = 'md', showText = true, onBrandBg = false }: BrandLogoProps) {
  const iconSize = size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-20 h-20' : 'w-11 h-11';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`${iconSize} shrink-0 inline-flex items-center justify-center rounded-full ${
          onBrandBg
            ? 'bg-[#F5F5F0] p-1 shadow-sm'
            : 'dark:bg-[#F5F5F0] dark:p-0.5'
        }`}
      >
        <svg
          viewBox="0 0 64 64"
          className="w-full h-full"
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <linearGradient id="ieadalpe-ring" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#003366" />
              <stop offset="100%" stopColor="#006633" />
            </linearGradient>
          </defs>
          {/* Anel em degradê da marca */}
          <circle
            cx="32"
            cy="32"
            r="28"
            fill="#F5F5F0"
            stroke="url(#ieadalpe-ring)"
            strokeWidth="4.5"
          />
          {/* Arco interno */}
          <path
            d="M14 40 A20 20 0 0 1 50 40"
            fill="none"
            stroke="#003366"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Chama e globo estilizados */}
          <path
            d="M32 13 C36 18 37 22 32 27 C27 22 28 18 32 13 Z"
            fill="#006633"
          />
          <circle cx="32" cy="33" r="6" fill="none" stroke="#003366" strokeWidth="1.8" />
          <path d="M26 33 H38 M32 27 V39" stroke="#003366" strokeWidth="1.3" />
          {/* Livro aberto */}
          <path
            d="M17 42 Q24.5 39 32 43 Q39.5 39 47 42 L47 49 Q39.5 46 32 50 Q24.5 46 17 49 Z"
            fill="#003366"
          />
          <path
            d="M32 43 V50"
            stroke="#F5F5F0"
            strokeWidth="1.4"
          />
        </svg>
      </span>
      {showText && (
        <span className="flex flex-col leading-none text-left">
          <span
            className={`text-sm sm:text-base font-bold tracking-tight ${
              onBrandBg ? 'text-[#F5F5F0]' : 'text-[var(--color-primary)]'
            }`}
          >
            EBD 2.0
          </span>
          <span
            className={`text-[11px] font-semibold tracking-wider uppercase ${
              onBrandBg ? 'text-[#C9D6E3]' : 'text-[var(--color-text-muted)]'
            }`}
          >
            IEADALPE
          </span>
        </span>
      )}
    </span>
  );
}

import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  nameEn?: string;
  tagline?: string;
}

/**
 * Faithful vector recreation of the MR. FOOD emblem:
 * Golden royal lattice crown centered above a minimalist white plate flanked by fork and knife.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showText = false,
  nameEn = 'MR. FOOD',
  tagline = 'GOOD FOOD & GOOD MOOD',
}) => {
  const dimensions =
    size === 'sm' ? 'w-10 h-10' : size === 'lg' ? 'w-28 h-28' : 'w-16 h-16';

  return (
    <div className="inline-flex flex-col items-center select-none">
      <svg
        viewBox="0 0 120 124"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={dimensions}
        aria-hidden="true"
      >
        {/* Golden Royal Crown */}
        <path
          d="M36 39L30 19L45 30L60 10L75 30L90 19L84 39H36Z"
          stroke="#F5A61C"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M39 39L51 22L60 39L69 22L81 39"
          stroke="#F5A61C"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <line x1="35" y1="43" x2="85" y2="43" stroke="#F5A61C" strokeWidth="3.2" strokeLinecap="round" />
        {/* Crown accents */}
        <circle cx="60" cy="6.5" r="2.2" fill="#F5A61C" />
        <circle cx="48" cy="17" r="1.7" fill="#F5A61C" />
        <circle cx="72" cy="17" r="1.7" fill="#F5A61C" />

        {/* Left Fork */}
        <path
          d="M21 56V73C21 77.4 24.6 81 29 81C33.4 81 37 77.4 37 73V56"
          stroke="#FFFFFF"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line x1="29" y1="56" x2="29" y2="112" stroke="#FFFFFF" strokeWidth="4.4" strokeLinecap="round" />

        {/* Center Plate (Inner Circle + Outer Open Arcs) */}
        <circle cx="60" cy="82" r="17.5" stroke="#FFFFFF" strokeWidth="4.2" />
        <path
          d="M42 61C47.2 55.6 53.3 53 60 53C66.7 53 72.8 55.6 78 61"
          stroke="#FFFFFF"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d="M39 98C44.5 106.5 51.8 111 60 111C68.2 111 75.5 106.5 81 98"
          stroke="#FFFFFF"
          strokeWidth="4.2"
          strokeLinecap="round"
        />

        {/* Right Knife */}
        <path
          d="M90 112V56C97.5 56 102 64.5 102 77.5C102 84.5 98.8 89 90 89"
          stroke="#FFFFFF"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {showText && (
        <div className="text-center mt-2">
          <div className="font-latin text-2xl sm:text-3xl font-extrabold tracking-wider text-white leading-none">
            {nameEn}
          </div>
          {tagline && (
            <div className="font-latin text-[11px] tracking-[0.18em] text-zinc-300 mt-1.5">
              {tagline}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

import React from 'react';

interface BarcaCrestProps {
  className?: string;
}

export const BarcaCrest: React.FC<BarcaCrestProps> = ({ className = 'w-5 h-5' }) => {
  return (
    <svg
      viewBox="0 0 64 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="FC Barcelona Crest"
    >
      <path
        d="M6 10C18 4 46 4 58 10L56 38C55 52 43 62 32 68C21 62 9 52 8 38L6 10Z"
        fill="#0B132B"
        stroke="#D4AF37"
        strokeWidth="3.5"
      />
      {/* Top left St. George cross quadrant */}
      <path d="M10 13L32 10V31H10V13Z" fill="#F8FAFC" />
      <rect x="19" y="11" width="4" height="20" fill="#DC2626" />
      <rect x="10" y="19" width="22" height="4" fill="#DC2626" />
      {/* Top right Senyera stripes */}
      <path d="M32 10L54 13V31H32V10Z" fill="#FACC15" />
      <rect x="36" y="11" width="3.5" height="20" fill="#DC2626" />
      <rect x="43" y="12" width="3.5" height="19" fill="#DC2626" />
      <rect x="50" y="13" width="3" height="18" fill="#DC2626" />
      {/* Gold divider band */}
      <rect x="9" y="30" width="46" height="6" fill="#D4AF37" />
      {/* Blaugrana bottom stripes */}
      <clipPath id="crest-bottom-clip">
        <path d="M10 36H54L53 40C51 51 42 60 32 65C22 60 13 51 11 40L10 36Z" />
      </clipPath>
      <g clipPath="url(#crest-bottom-clip)">
        <rect x="10" y="36" width="9" height="30" fill="#004D98" />
        <rect x="19" y="36" width="9" height="30" fill="#A50044" />
        <rect x="28" y="36" width="8" height="30" fill="#004D98" />
        <rect x="36" y="36" width="9" height="30" fill="#A50044" />
        <rect x="45" y="36" width="9" height="30" fill="#004D98" />
      </g>
      {/* Classic match ball center accent */}
      <circle cx="32" cy="49" r="5.5" fill="#D4AF37" stroke="#0B132B" strokeWidth="1.5" />
    </svg>
  );
};

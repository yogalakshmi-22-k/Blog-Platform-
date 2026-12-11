import { useState } from 'react';

interface PostCoverProps {
  src?: string;
  title: string;
  category: string;
  className?: string;
}

const PALETTES = [
  { bg: '#0F172A', accent: '#4F46E5', stroke: '#334155' },
  { bg: '#1E1B4B', accent: '#6366F1', stroke: '#312E81' },
  { bg: '#1E293B', accent: '#3B82F6', stroke: '#475569' },
  { bg: '#172554', accent: '#60A5FA', stroke: '#1E3A8A' },
];

export function PostCover({ src, title, category, className = '' }: PostCoverProps) {
  const [failed, setFailed] = useState(false);

  const hasValidSrc = Boolean(src && src.trim().length > 0 && !failed);
  if (hasValidSrc) {
    return (
      <img
        src={src}
        alt={title}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  // Deterministic architectural editorial SVG cover when no image is set or image fails
  const hash = title.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const palette = PALETTES[hash % PALETTES.length];

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden p-6 text-white ${className}`}
      style={{ backgroundColor: palette.bg }}
      aria-label={title}
    >
      <svg
        viewBox="0 0 400 260"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <pattern id={`grid-${hash}`} width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke={palette.stroke} strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="400" height="260" fill={`url(#grid-${hash})`} />
        <circle cx="320" cy="70" r="64" fill="none" stroke={palette.accent} strokeWidth="1.5" />
        <circle cx="320" cy="70" r="34" fill={palette.accent} fillOpacity="0.22" />
        <line x1="24" y1="210" x2="210" y2="210" stroke={palette.accent} strokeWidth="1.5" />
      </svg>

      <span className="relative z-10 text-xs font-medium tracking-wider text-indigo-200">
        {category}
      </span>
      <p className="relative z-10 line-clamp-2 font-serif text-lg font-medium leading-snug text-white">
        {title}
      </p>
    </div>
  );
}

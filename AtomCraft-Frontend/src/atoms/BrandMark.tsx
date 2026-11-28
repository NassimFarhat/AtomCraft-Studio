import { useId } from "react";

export interface BrandMarkProps {
  size?: number;
}

/** The AtomCraft Studio mark: a nucleus with three orbits, drawn with the theme's brand colours. */
export function BrandMark({ size = 28 }: BrandMarkProps) {
  const gradient = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="studio-brandmark">
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--ac-color-primary-solid)" />
          <stop offset="1" stopColor="var(--ac-color-info-solid)" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${gradient})`} />
      <g fill="none" stroke="var(--ac-color-primary-on-solid)" strokeWidth="1.6" opacity="0.95">
        <ellipse cx="16" cy="16" rx="10" ry="4.2" />
        <ellipse cx="16" cy="16" rx="10" ry="4.2" transform="rotate(60 16 16)" />
        <ellipse cx="16" cy="16" rx="10" ry="4.2" transform="rotate(120 16 16)" />
      </g>
      <circle cx="16" cy="16" r="2.6" fill="var(--ac-color-primary-on-solid)" />
    </svg>
  );
}

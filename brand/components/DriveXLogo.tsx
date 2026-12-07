// DriveX logo components — React / Next.js, no dependencies.
// Wordmark renders as live text in Fraunces (set up via next/font — see README),
// so it stays crisp and accessible. The mark is pure SVG geometry.

import * as React from 'react';

const C = {
  navy: '#1B2E45',
  lobster: '#C8452D',
  coral: '#D9533A',
  cream: '#F6F1E7',
};

type Tone = 'light' | 'dark';

/** The crossroads mark. `tile` = rounded-square app-icon style; otherwise glyph only. */
export function DriveXMark({
  size = 40,
  tone = 'light',
  tile = true,
  title = 'DriveX',
  className,
}: {
  size?: number;
  tone?: Tone; // 'light' = for light backgrounds, 'dark' = for navy/dark backgrounds
  tile?: boolean;
  title?: string;
  className?: string;
}) {
  const tileFill = tone === 'light' ? C.navy : C.cream;
  const arrow = tile ? (tone === 'light' ? C.cream : C.navy) : tone === 'light' ? C.navy : C.cream;
  const bar = !tile && tone === 'dark' ? C.coral : C.lobster;
  return (
    <svg
      width={size}
      height={size}
      viewBox={tile ? '0 0 200 200' : '30 30 140 140'}
      {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}
      className={className}
    >
      {tile && <rect width="200" height="200" rx="40" fill={tileFill} />}
      <line x1="50" y1="50" x2="150" y2="150" stroke={bar} strokeWidth="26" />
      <line x1="50" y1="150" x2="132" y2="68" stroke={arrow} strokeWidth="26" />
      <polygon points="164,36 114,54 146,86" fill={arrow} />
    </svg>
  );
}

/** Wordmark: "Drive" in navy (or cream on dark), "X" in lobster (coral on dark). */
export function DriveXWordmark({
  tone = 'light',
  className = '',
  style,
}: {
  tone?: Tone;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <span
      className={className}
      style={{
        fontFamily: 'var(--font-fraunces), Georgia, serif',
        fontWeight: 600,
        fontVariationSettings: '"opsz" 144',
        letterSpacing: '-0.02em',
        lineHeight: 1,
        color: tone === 'light' ? C.navy : C.cream,
        ...style,
      }}
    >
      Drive<span style={{ color: tone === 'light' ? C.lobster : C.coral }}>X</span>
    </span>
  );
}

/** Horizontal lockup. `height` drives everything: mark = height, wordmark cap ≈ 0.62 × height. */
export function DriveXLogo({
  height = 40,
  tone = 'light',
  showMark = true,
  className = '',
}: {
  height?: number;
  tone?: Tone;
  showMark?: boolean;
  className?: string;
}) {
  return (
    <span
      className={className}
      style={{ display: 'inline-flex', alignItems: 'center', gap: height * 0.225 }}
      aria-label="DriveX"
      role="img"
    >
      {showMark && <DriveXMark size={height} tone={tone} title="" />}
      <DriveXWordmark tone={tone} style={{ fontSize: height * 0.88 }} />
    </span>
  );
}

/** Small footer credit for client apps built by DriveX. */
export function BuiltByDriveX({ tone = 'light' }: { tone?: Tone }) {
  const text = tone === 'light' ? '#4A5560' : '#B9C2CE';
  return (
    <a
      href="https://drivexcanada.com"
      target="_blank"
      rel="noopener noreferrer"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        fontSize: 13,
        color: text,
        textDecoration: 'none',
        fontFamily: 'var(--font-archivo), system-ui, sans-serif',
      }}
    >
      <DriveXMark size={18} tone={tone} title="" />
      <span>
        Built by <DriveXWordmark tone={tone} style={{ fontSize: 15 }} />
      </span>
    </a>
  );
}

/** The xLaunch mark: an X whose rising stroke lifts off into a spark, with launch trails behind it. Original artwork,
 *  plain SVG. No hooks here, so it renders anywhere (client components, server components, next/og images).
 *  `id` must be unique on the page: gradients are looked up by id. */

const RISE = "M6.2 17.8 16.6 7.4"; // the launch stroke, lower left to upper right
const CROSS = "M6.6 6.6 17.4 17.4"; // the other half of the X
const SPARK = "M19.6 2.2l.75 1.65 1.65.75-1.65.75-.75 1.65-.75-1.65-1.65-.75 1.65-.75Z";
const TRAILS = "M2.8 21.2 4.2 19.8M2.6 17.6 3.4 16.8M6.4 21.4 7.2 20.6";

export const BRAND = { light: "#c4b5fd", mid: "#8b5cf6", deep: "#5b21b6" };

export function GlassMark({ id, size }: { id: string; size: number }) {
  const g = (n: string) => `${id}-${n}`;
  const w = size < 40 ? 3.4 : 3.1;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden style={{ flexShrink: 0 }}>
      <defs>
        <linearGradient id={g("rise")} gradientUnits="userSpaceOnUse" x1="5" y1="19" x2="18" y2="6">
          <stop offset="0" stopColor={BRAND.deep} />
          <stop offset="0.55" stopColor={BRAND.mid} />
          <stop offset="1" stopColor={BRAND.light} />
        </linearGradient>
        <linearGradient id={g("cross")} gradientUnits="userSpaceOnUse" x1="6" y1="6" x2="18" y2="18">
          <stop offset="0" stopColor={BRAND.mid} stopOpacity="0.95" />
          <stop offset="1" stopColor={BRAND.deep} stopOpacity="0.85" />
        </linearGradient>
      </defs>
      <path d={CROSS} stroke={`url(#${g("cross")})`} strokeWidth={w} strokeLinecap="round" />
      <path d={RISE} stroke={`url(#${g("rise")})`} strokeWidth={w} strokeLinecap="round" />
      {size >= 40 && <path d="M8.2 14.6 14.4 8.4" stroke="#fff" strokeWidth="0.7" strokeLinecap="round" opacity="0.35" />}
      <path d={SPARK} fill={BRAND.light} />
      <path d={TRAILS} stroke={BRAND.mid} strokeWidth="1.3" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}

/** The app-icon version: a violet glass tile with a white X lifting off. */
export function GlassTile({ id, size }: { id: string; size: number }) {
  const g = (n: string) => `${id}-${n}`;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <defs>
        <radialGradient id={g("tile")} cx="0.3" cy="0.15" r="1.1">
          <stop offset="0" stopColor="#a78bfa" />
          <stop offset="0.55" stopColor="#7c3aed" />
          <stop offset="1" stopColor="#4c1d95" />
        </radialGradient>
        <linearGradient id={g("rim")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.7" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      <rect width="24" height="24" rx="6" fill={`url(#${g("tile")})`} />
      <rect x="0.25" y="0.25" width="23.5" height="23.5" rx="5.8" fill="none" stroke={`url(#${g("rim")})`} strokeWidth="0.4" />
      <path d="M0 6a6 6 0 0 1 6-6h12a6 6 0 0 1 6 6v3.2C17 11 7 11 0 8.5Z" fill="#fff" opacity="0.1" />
      <g transform="translate(2.6 2.6) scale(.78)">
        <path d={CROSS} stroke="#fff" strokeWidth="3.2" strokeLinecap="round" opacity="0.6" />
        <path d={RISE} stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
        <path d={SPARK} fill="#fff" />
        <path d={TRAILS} stroke="#fff" strokeWidth="1.4" strokeLinecap="round" opacity="0.55" />
      </g>
    </svg>
  );
}

/** Splits a camel-cased name ("xLaunch") so the second half takes the accent colour; other names show as they are. */
export function splitName(name: string): [string, string] {
  const i = name.slice(1).search(/[A-Z]/);
  return i < 0 ? [name, ""] : [name.slice(0, i + 1), name.slice(i + 1)];
}

/** The Xorbit mark: an X with a coin's orbit around it and a spark riding the ring. Original artwork, plain SVG.
 *  No hooks here, so it renders anywhere (client components, server components, next/og images).
 *  `id` must be unique on the page: gradients are looked up by id. */

const RISE = "M7 17 17 7"; // lower left to upper right
const CROSS = "M7 7 17 17";
// The orbit: an ellipse tilted -28 degrees; split in two so the X can cross in front of its back half.
const ORBIT_BACK = "M1.3 15.4C0.5 13 4.7 9.6 10.7 7.7 16.7 5.8 21.9 6.2 22.7 8.6";
const ORBIT_FRONT = "M22.7 8.6C23.5 11 19.3 14.4 13.3 16.3 7.3 18.2 2.1 17.8 1.3 15.4";
const SPARK = "M20.6 11.2l.62 1.38 1.38.62-1.38.62-.62 1.38-.62-1.38-1.38-.62 1.38-.62Z";

export const BRAND = { light: "#c4b5fd", mid: "#8b5cf6", deep: "#5b21b6" };

export function GlassMark({ id, size }: { id: string; size: number }) {
  const g = (n: string) => `${id}-${n}`;
  const w = size < 40 ? 3.3 : 3;
  return (
    <svg width={size} height={size} viewBox="-0.5 0 25 24" aria-hidden style={{ flexShrink: 0 }}>
      <defs>
        <linearGradient id={g("x")} gradientUnits="userSpaceOnUse" x1="6" y1="18" x2="18" y2="6">
          <stop offset="0" stopColor={BRAND.deep} />
          <stop offset="0.55" stopColor={BRAND.mid} />
          <stop offset="1" stopColor={BRAND.light} />
        </linearGradient>
      </defs>
      <path d={ORBIT_BACK} fill="none" stroke={BRAND.mid} strokeWidth="1.1" strokeLinecap="round" opacity="0.45" />
      <path d={CROSS} stroke={`url(#${g("x")})`} strokeWidth={w} strokeLinecap="round" opacity="0.85" />
      <path d={RISE} stroke={`url(#${g("x")})`} strokeWidth={w} strokeLinecap="round" />
      <path d={ORBIT_FRONT} fill="none" stroke={BRAND.light} strokeWidth="1.2" strokeLinecap="round" />
      <path d={SPARK} fill="#fff" />
    </svg>
  );
}

/** The app-icon version: a violet glass tile with a white X and its orbit. */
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
      </defs>
      <rect width="24" height="24" rx="6" fill={`url(#${g("tile")})`} />
      <path d="M0 6a6 6 0 0 1 6-6h12a6 6 0 0 1 6 6v3.2C17 11 7 11 0 8.5Z" fill="#fff" opacity="0.1" />
      <g transform="translate(2.9 2.9) scale(.76)">
        <path d={ORBIT_BACK} fill="none" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" opacity="0.45" />
        <path d={CROSS} stroke="#fff" strokeWidth="3.2" strokeLinecap="round" opacity="0.7" />
        <path d={RISE} stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
        <path d={ORBIT_FRONT} fill="none" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
        <path d={SPARK} fill="#fff" stroke="#6d28d9" strokeWidth="0.7" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** Splits the name so the second part takes the accent colour: at a capital ("xLaunch" → x + Launch), or after the
 *  first letter when there is none ("Xorbit" → X + orbit). */
export function splitName(name: string): [string, string] {
  const i = name.slice(1).search(/[A-Z]/);
  return i < 0 ? [name.slice(0, 1), name.slice(1)] : [name.slice(0, i + 1), name.slice(i + 1)];
}

/** The chain's native coin: what pools pair with, what fees are paid in (OKB on X Layer). Safe to import anywhere. */
export const NATIVE = process.env.NEXT_PUBLIC_NATIVE_SYMBOL || "OKB";
export const NATIVE_NAME = process.env.NEXT_PUBLIC_NATIVE_NAME || "OKB";
/** Quick-buy amounts in the native coin (about $17 to $850 at $85 per OKB). */
export const BUY_PRESETS = (process.env.NEXT_PUBLIC_BUY_PRESETS || "0.2,1,2,10")
  .split(",")
  .map((s) => s.trim())
  .filter((s) => /^\d+(\.\d+)?$/.test(s));

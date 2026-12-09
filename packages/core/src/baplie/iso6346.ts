/** ISO 6346 container identification: shape and check digit (design §8.2). */

const LETTER_VALUE: Record<string, number> = (() => {
  const m: Record<string, number> = {};
  let v = 10;
  for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
    if (v % 11 === 0) v++; // multiples of 11 are skipped
    m[ch] = v++;
  }
  return m;
})();

const SHAPE = /^[A-Z]{3}[UJZ]\d{7}$/;

/** Check digit for the first 10 characters (owner, category, serial). */
export function checkDigit(first10: string): number | undefined {
  if (!/^[A-Z]{4}\d{6}$/.test(first10)) return undefined;
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const ch = first10.charAt(i);
    const v = i < 4 ? (LETTER_VALUE[ch] ?? 0) : Number(ch);
    sum += v * 2 ** i;
  }
  return (sum % 11) % 10;
}

/** `AAAU1234567`: three owner letters, category U/J/Z, six digits, check digit. */
export function hasIso6346Shape(id: string): boolean {
  return SHAPE.test(id);
}

export type Iso6346Status = "valid" | "bad-check-digit" | "bad-format";

export function validateIso6346(id: string): Iso6346Status {
  if (!SHAPE.test(id)) return "bad-format";
  return checkDigit(id.slice(0, 10)) === Number(id.charAt(10)) ? "valid" : "bad-check-digit";
}

export function isValidIso6346(id: string): boolean {
  return validateIso6346(id) === "valid";
}

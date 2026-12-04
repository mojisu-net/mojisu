// Classifies one character from `splitCharacters`.

const ASCII_MAX = 0x7e;
const HALF_WIDTH_KATAKANA_MIN = 0xff61;
const HALF_WIDTH_KATAKANA_MAX = 0xff9f;
const SPACE = /^[\p{Zs}\t]$/u;

export function isLineBreak(character: string): boolean {
  return character === "\n";
}

/** True for half-width spaces, full-width spaces, tabs, and other Unicode spaces. */
export function isSpace(character: string): boolean {
  return SPACE.test(character);
}

/**
 * True for ASCII and half-width katakana. Every other character is full-width.
 * A character built from several code points (an emoji sequence, a letter plus
 * a combining mark) is full-width.
 */
export function isHalfWidth(character: string): boolean {
  const codePoint = character.codePointAt(0);
  if (codePoint === undefined) return false;
  const isSingleCodePoint = character.length === String.fromCodePoint(codePoint).length;
  if (!isSingleCodePoint) return false;
  return (
    codePoint <= ASCII_MAX ||
    (codePoint >= HALF_WIDTH_KATAKANA_MIN && codePoint <= HALF_WIDTH_KATAKANA_MAX)
  );
}

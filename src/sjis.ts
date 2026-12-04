// Shift_JIS byte counting, using the Windows-31J (CP932) table that browsers
// implement. The platform has a Shift_JIS decoder but no encoder, so this file
// decodes every valid byte sequence once and keeps the reverse lookup.

import { createShiftJisDecoder } from "./runtime.js";

type ByteWidth = 1 | 2;

const LEAD_BYTE_MIN = 0x81;
const LEAD_BYTE_MAX = 0xfc;
const TRAIL_BYTE_MIN = 0x40;
const TRAIL_BYTE_MAX = 0xfc;

// Characters that JIS X 0201 or JIS X 0208 Shift_JIS encodes but the CP932
// table maps to a different code point. Input methods on macOS and iOS
// produce the left-hand forms, so a writer expects them to count.
const JIS_ALIASES: ReadonlyArray<readonly [string, ByteWidth]> = [
  ["\u00A5", 1], // YEN SIGN
  ["\u203E", 1], // OVERLINE
  ["\u301C", 2], // WAVE DASH
  ["\u2212", 2], // MINUS SIGN
  ["\u2014", 2], // EM DASH
  ["\u2016", 2], // DOUBLE VERTICAL LINE
  ["\u00A2", 2], // CENT SIGN
  ["\u00A3", 2], // POUND SIGN
  ["\u00AC", 2], // NOT SIGN
];

function decodeOrNull(decoder: TextDecoder, bytes: number[]): string | null {
  try {
    return decoder.decode(Uint8Array.from(bytes));
  } catch {
    // A fatal decoder throws on a byte sequence the table does not define.
    return null;
  }
}

function buildWidthTable(): ReadonlyMap<string, ByteWidth> {
  const decoder = createShiftJisDecoder();
  const table = new Map<string, ByteWidth>();

  for (let byte = 0; byte <= 0xff; byte++) {
    const decoded = decodeOrNull(decoder, [byte]);
    if (decoded !== null && !table.has(decoded)) table.set(decoded, 1);
  }
  for (let lead = LEAD_BYTE_MIN; lead <= LEAD_BYTE_MAX; lead++) {
    for (let trail = TRAIL_BYTE_MIN; trail <= TRAIL_BYTE_MAX; trail++) {
      const decoded = decodeOrNull(decoder, [lead, trail]);
      if (decoded !== null && !table.has(decoded)) table.set(decoded, 2);
    }
  }
  for (const [character, width] of JIS_ALIASES) {
    if (!table.has(character)) table.set(character, width);
  }
  return table;
}

let cachedTable: ReadonlyMap<string, ByteWidth> | null = null;

function widthTable(): ReadonlyMap<string, ByteWidth> {
  cachedTable ??= buildWidthTable();
  return cachedTable;
}

/** Byte width of one character, or null if Shift_JIS cannot encode it. */
function characterWidth(character: string, table: ReadonlyMap<string, ByteWidth>): number | null {
  let width = 0;
  for (const codePoint of character) {
    const codePointWidth = table.get(codePoint);
    if (codePointWidth === undefined) return null;
    width += codePointWidth;
  }
  return width;
}

export interface ShiftJisLength {
  /** Bytes for the characters that Shift_JIS can encode. */
  readonly bytes: number;
  /** Characters that Shift_JIS cannot encode, such as emoji. */
  readonly unencodable: number;
}

/** Counts Shift_JIS bytes for characters from `splitCharacters`. */
export function shiftJisByteLength(characters: readonly string[]): ShiftJisLength {
  const table = widthTable();
  let bytes = 0;
  let unencodable = 0;
  for (const character of characters) {
    const width = characterWidth(character, table);
    if (width === null) unencodable += 1;
    else bytes += width;
  }
  return { bytes, unencodable };
}

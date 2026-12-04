import { utf8ByteLength } from "./bytes.js";
import { isHalfWidth, isLineBreak, isSpace } from "./classify.js";
import { genkoPages, type GenkoPages } from "./genko.js";
import { splitCharacters } from "./segment.js";
import { shiftJisByteLength } from "./sjis.js";

export { utf8ByteLength } from "./bytes.js";
export { isHalfWidth, isLineBreak, isSpace } from "./classify.js";
export {
  GENKO_CELLS_PER_PAGE,
  GENKO_CELLS_PER_ROW,
  GENKO_ROWS_PER_PAGE,
  genkoPages,
  type GenkoPages,
} from "./genko.js";
export { normalizeLineBreaks, splitCharacters } from "./segment.js";
export { shiftJisByteLength, type ShiftJisLength } from "./sjis.js";
export { UnsupportedRuntimeError } from "./runtime.js";

export interface TextCounts {
  /** Every character, including spaces and line breaks. */
  readonly total: number;
  readonly withoutLineBreaks: number;
  /** Without spaces and without line breaks. */
  readonly withoutSpaces: number;
  readonly fullWidth: number;
  readonly halfWidth: number;
  readonly lines: number;
  readonly utf8Bytes: number;
  readonly shiftJisBytes: number;
  readonly shiftJisUnencodable: number;
  readonly genko: GenkoPages;
}

/** Computes every count at once. Runs entirely in the caller's runtime. */
export function countText(text: string): TextCounts {
  const characters = splitCharacters(text);
  const lineBreaks = characters.filter(isLineBreak).length;
  const visible = characters.filter((character) => !isLineBreak(character));
  const spaces = visible.filter(isSpace).length;
  const halfWidth = visible.filter(isHalfWidth).length;
  const shiftJis = shiftJisByteLength(characters);

  return {
    total: characters.length,
    withoutLineBreaks: visible.length,
    withoutSpaces: visible.length - spaces,
    fullWidth: visible.length - halfWidth,
    halfWidth,
    lines: characters.length === 0 ? 0 : lineBreaks + 1,
    utf8Bytes: utf8ByteLength(text),
    shiftJisBytes: shiftJis.bytes,
    shiftJisUnencodable: shiftJis.unencodable,
    genko: genkoPages(characters),
  };
}

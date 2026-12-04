import { normalizeLineBreaks } from "./segment.js";

const encoder = new TextEncoder();

/** UTF-8 byte length. Each line break counts as one byte (LF). */
export function utf8ByteLength(text: string): number {
  return encoder.encode(normalizeLineBreaks(text)).length;
}

// Splits text into the characters a reader sees.

import { createGraphemeSegmenter } from "./runtime.js";

const LINE_BREAK = "\n";
const ANY_LINE_BREAK = /\r\n|\r/g;

// Half-width voiced (U+FF9E) and semi-voiced (U+FF9F) sound marks.
// Unicode attaches them to the preceding kana, but Shift_JIS and Japanese
// form validators count them as their own character.
const HALF_WIDTH_SOUND_MARK_SPLIT = /[\uFF9E\uFF9F]|[^\uFF9E\uFF9F]+/gu;
const HAS_HALF_WIDTH_SOUND_MARK = /[\uFF9E\uFF9F]/u;

let cachedSegmenter: Intl.Segmenter | null = null;

function segmenter(): Intl.Segmenter {
  cachedSegmenter ??= createGraphemeSegmenter();
  return cachedSegmenter;
}

/** Converts CRLF and CR line endings to LF. */
export function normalizeLineBreaks(text: string): string {
  return text.replace(ANY_LINE_BREAK, LINE_BREAK);
}

/**
 * Returns one array item per user-perceived character.
 * Emoji sequences and combining marks stay together. Line breaks become "\n".
 */
export function splitCharacters(text: string): string[] {
  const normalized = normalizeLineBreaks(text);
  const characters: string[] = [];
  for (const { segment } of segmenter().segment(normalized)) {
    if (HAS_HALF_WIDTH_SOUND_MARK.test(segment)) {
      characters.push(...(segment.match(HALF_WIDTH_SOUND_MARK_SPLIT) ?? [segment]));
    } else {
      characters.push(segment);
    }
  }
  return characters;
}

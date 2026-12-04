import { describe, expect, it } from "vitest";
import { splitCharacters } from "./segment.js";
import { isHalfWidth, isLineBreak, isSpace } from "./classify.js";
import { utf8ByteLength } from "./bytes.js";
import { shiftJisByteLength } from "./sjis.js";
import { genkoPages } from "./genko.js";
import { countText } from "./index.js";

const FAMILY = "\u{1F468}‍\u{1F469}‍\u{1F467}"; // 👨‍👩‍👧
const FLAG_JP = "\u{1F1EF}\u{1F1F5}"; // 🇯🇵
const GA_DECOMPOSED = "が"; // か + combining dakuten
const FULL_WIDTH_SPACE = "　";

// Mixed sample used across the suite. Expected values are worked out by hand
// in the comments beside each assertion.
const SAMPLE = `こんにちは${FULL_WIDTH_SPACE}世界！\nHello, ﾜｰﾙﾄﾞ ${FAMILY}${FLAG_JP}\n${GA_DECOMPOSED}`;

describe("splitCharacters", () => {
  it("returns no characters for empty text", () => {
    expect(splitCharacters("")).toEqual([]);
  });

  it("counts a ZWJ emoji sequence as one character", () => {
    expect(splitCharacters(FAMILY)).toHaveLength(1);
  });

  it("counts a flag as one character", () => {
    expect(splitCharacters(FLAG_JP)).toHaveLength(1);
  });

  it("counts a keycap emoji as one character", () => {
    expect(splitCharacters("1️⃣")).toHaveLength(1);
  });

  it("counts a base letter plus combining mark as one character", () => {
    expect(splitCharacters(GA_DECOMPOSED)).toHaveLength(1);
    expect(splitCharacters("é")).toHaveLength(1);
  });

  it("counts a surrogate-pair kanji as one character", () => {
    expect(splitCharacters("\u{20BB7}野家")).toHaveLength(3); // 𠮷野家
  });

  it("counts half-width katakana with a voiced mark as two characters", () => {
    expect(splitCharacters("ｶﾞ")).toEqual(["ｶ", "ﾞ"]);
    expect(splitCharacters("ﾊﾟﾝ")).toEqual(["ﾊ", "ﾟ", "ﾝ"]);
  });

  it("treats CRLF, CR, and LF as one line break each", () => {
    expect(splitCharacters("a\r\nb\rc\nd")).toEqual(["a", "\n", "b", "\n", "c", "\n", "d"]);
  });
});

describe("classify", () => {
  it("detects line breaks", () => {
    expect(isLineBreak("\n")).toBe(true);
    expect(isLineBreak(" ")).toBe(false);
  });

  it("detects half-width, full-width, and tab spaces", () => {
    expect(isSpace(" ")).toBe(true);
    expect(isSpace(FULL_WIDTH_SPACE)).toBe(true);
    expect(isSpace("\t")).toBe(true);
    expect(isSpace("\n")).toBe(false);
    expect(isSpace("あ")).toBe(false);
  });

  it("classifies ASCII and half-width katakana as half-width", () => {
    for (const ch of ["a", "Z", "0", "~", " ", "ｱ", "ﾟ", "｡"]) {
      expect(isHalfWidth(ch), ch).toBe(true);
    }
  });

  it("classifies kana, kanji, full-width forms, symbols, and emoji as full-width", () => {
    for (const ch of ["あ", "ア", "漢", "Ａ", "１", FULL_WIDTH_SPACE, "①", "…", FAMILY, "é"]) {
      expect(isHalfWidth(ch), ch).toBe(false);
    }
  });
});

describe("utf8ByteLength", () => {
  it("counts 1 byte for ASCII, 3 for kana, 4 for emoji", () => {
    expect(utf8ByteLength("a")).toBe(1);
    expect(utf8ByteLength("あ")).toBe(3);
    expect(utf8ByteLength("ｱ")).toBe(3);
    expect(utf8ByteLength("\u{1F600}")).toBe(4);
  });

  it("counts a line break as one byte whatever the input form", () => {
    expect(utf8ByteLength("a\r\nb")).toBe(3);
  });
});

describe("shiftJisByteLength", () => {
  it("counts 1 byte for ASCII and half-width katakana", () => {
    expect(shiftJisByteLength(["a", "ｱ", "ﾞ", "\n"])).toEqual({ bytes: 4, unencodable: 0 });
  });

  it("counts 2 bytes for kana, kanji, full-width forms, and NEC symbols", () => {
    expect(shiftJisByteLength(["あ", "漢", "Ａ", FULL_WIDTH_SPACE, "①", "髙"])).toEqual({
      bytes: 12,
      unencodable: 0,
    });
  });

  it("counts the wave dash and yen sign that differ between JIS and CP932 tables", () => {
    expect(shiftJisByteLength(["〜"])).toEqual({ bytes: 2, unencodable: 0 }); // 〜
    expect(shiftJisByteLength(["～"])).toEqual({ bytes: 2, unencodable: 0 }); // ～
    expect(shiftJisByteLength(["¥"])).toEqual({ bytes: 1, unencodable: 0 }); // ¥
  });

  it("reports characters Shift_JIS cannot encode without adding bytes", () => {
    expect(shiftJisByteLength([FAMILY, "\u{20BB7}", GA_DECOMPOSED, "a"])).toEqual({
      bytes: 1,
      unencodable: 3,
    });
  });
});

describe("genkoPages", () => {
  const chars = (n: number) => Array.from({ length: n }, () => "あ");

  it("returns zero for empty text", () => {
    expect(genkoPages([])).toEqual({ rows: 0, layoutPages: 0, simplePages: 0 });
  });

  it("fits exactly 400 characters on one page", () => {
    expect(genkoPages(chars(400))).toEqual({ rows: 20, layoutPages: 1, simplePages: 1 });
  });

  it("starts a second page at 401 characters", () => {
    expect(genkoPages(chars(401))).toEqual({ rows: 21, layoutPages: 2, simplePages: 2 });
  });

  it("ends the row at a line break", () => {
    // 5 characters, break, 5 characters: two rows.
    expect(genkoPages([...chars(5), "\n", ...chars(5)]).rows).toBe(2);
  });

  it("does not add an empty row when a break follows a full row", () => {
    expect(genkoPages([...chars(20), "\n", ...chars(1)]).rows).toBe(2);
  });

  it("counts an empty line as a row", () => {
    expect(genkoPages(["あ", "\n", "\n", "あ"]).rows).toBe(3);
  });

  it("needs more layout pages than simple pages when lines are short", () => {
    // 21 one-character lines: 21 rows (2 pages), but only 21 characters (1 page).
    const text = Array.from({ length: 21 }, () => ["あ", "\n"]).flat().slice(0, -1);
    expect(genkoPages(text)).toEqual({ rows: 21, layoutPages: 2, simplePages: 1 });
  });
});

describe("countText", () => {
  it("returns zeros for empty text", () => {
    expect(countText("")).toEqual({
      total: 0,
      withoutLineBreaks: 0,
      withoutSpaces: 0,
      fullWidth: 0,
      halfWidth: 0,
      lines: 0,
      utf8Bytes: 0,
      shiftJisBytes: 0,
      shiftJisUnencodable: 0,
      genko: { rows: 0, layoutPages: 0, simplePages: 0 },
    });
  });

  it("counts the mixed Japanese and English sample", () => {
    expect(countText(SAMPLE)).toEqual({
      // Line 1: 9. Line 2: 6 + 1 + 5 + 1 + 1 + 1 = 15. Line 3: 1. Breaks: 2.
      total: 27,
      withoutLineBreaks: 25,
      // Minus one full-width space and two half-width spaces.
      withoutSpaces: 22,
      // Half-width: "Hello," 6, two spaces, five half-width kana.
      halfWidth: 13,
      fullWidth: 12,
      lines: 3,
      // 27 + 1 + 6 + 1 + 15 + 1 + 18 + 8 + 1 + 6.
      utf8Bytes: 84,
      // 18 + 1 + 13 + 1. Two emoji and the combining sequence do not encode.
      shiftJisBytes: 33,
      shiftJisUnencodable: 3,
      genko: { rows: 3, layoutPages: 1, simplePages: 1 },
    });
  });

  it("counts a trailing line break as a new empty line", () => {
    expect(countText("あ\n").lines).toBe(2);
  });

  it("gives the same result for CRLF and LF input", () => {
    expect(countText("あ\r\nい")).toEqual(countText("あ\nい"));
  });
});

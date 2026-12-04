// Keeps the examples in README.md true.
import { describe, expect, it } from "vitest";
import { countText, genkoPages, shiftJisByteLength, splitCharacters } from "./index.js";

describe("README examples", () => {
  it("matches the countText example", () => {
    expect(countText("こんにちは　世界！\nHello 👨‍👩‍👧")).toEqual({
      total: 17,
      withoutLineBreaks: 16,
      withoutSpaces: 14,
      fullWidth: 10,
      halfWidth: 6,
      lines: 2,
      utf8Bytes: 52,
      shiftJisBytes: 25,
      shiftJisUnencodable: 1,
      genko: { rows: 2, layoutPages: 1, simplePages: 1 },
    });
  });

  it("matches the string.length comparison", () => {
    expect("👨‍👩‍👧".length).toBe(8);
    expect("𠮷".length).toBe(2);
    expect(splitCharacters("👨‍👩‍👧𠮷")).toHaveLength(2);
  });

  it("counts a half-width kana plus sound mark as 2", () => {
    expect(splitCharacters("ｶﾞ")).toHaveLength(2);
  });

  it("matches the genkoPages example", () => {
    expect(genkoPages(splitCharacters("はじめに\n本文"))).toEqual({
      rows: 2,
      layoutPages: 1,
      simplePages: 1,
    });
  });

  it("accepts the listed JIS X 0208 forms at the stated widths", () => {
    expect(shiftJisByteLength(splitCharacters("〜−—‖¢£¬"))).toEqual({ bytes: 14, unencodable: 0 });
    expect(shiftJisByteLength(splitCharacters("¥‾"))).toEqual({ bytes: 2, unencodable: 0 });
  });
});

# mojisu

Count Japanese text the way forms, editors, and manuscript paper do.

```ts
import { countText } from "mojisu";

countText("こんにちは　世界！\nHello 👨‍👩‍👧");
// {
//   total: 17, withoutLineBreaks: 16, withoutSpaces: 14,
//   fullWidth: 10, halfWidth: 6, lines: 2,
//   utf8Bytes: 52, shiftJisBytes: 25, shiftJisUnencodable: 1,
//   genko: { rows: 2, layoutPages: 1, simplePages: 1 }
// }
```

`string.length` counts UTF-16 code units, so it reports 8 for one family emoji and 2 for a rare kanji such as 𠮷. mojisu counts what a reader sees, and adds the counts Japanese forms and print rules ask for.

Live demo: [mojisu.net](https://mojisu.net), a character counter built on this package.

Why these rules: [Counting Japanese text the way forms do](docs/counting-japanese-text.md) explains where `length` and `Intl.Segmenter` disagree with Japanese forms.

## Install

```bash
npm install mojisu
```

Zero dependencies. ESM only. Types included. Runs entirely in the caller's runtime and makes no network requests.

Requires `Intl.Segmenter` and a `TextDecoder` that supports `shift_jis`. Node 18 or later (default full-ICU build), Deno, Bun, and current browsers have both. If either is missing, the function that needs it throws `UnsupportedRuntimeError`. Importing the package never throws.

## What it counts

| Field | Meaning |
|---|---|
| `total` | Every character, including spaces and line breaks |
| `withoutLineBreaks` | `total` minus line breaks |
| `withoutSpaces` | Also minus half-width spaces, full-width spaces (U+3000), tabs, and other Unicode spaces |
| `fullWidth` | Characters that aren't half-width, excluding line breaks |
| `halfWidth` | ASCII and half-width katakana (U+FF61 to U+FF9F) |
| `lines` | Line count. Empty text has 0 lines. A trailing line break starts a new, empty line |
| `utf8Bytes` | UTF-8 bytes, with every line break counted as 1 byte |
| `shiftJisBytes` | Shift_JIS bytes for the characters it can encode |
| `shiftJisUnencodable` | Characters Shift_JIS can't encode, such as emoji |
| `genko` | 原稿用紙 (genkō yōshi) manuscript-paper rows and pages. See below |

## Counting rules

These are the decisions that differ between counters. Each one has a test.

- **Characters are grapheme clusters.** An emoji ZWJ sequence, a flag, a keycap, or a letter plus a combining mark counts as 1. A surrogate-pair kanji counts as 1.
- **Half-width sound marks count separately.** Unicode attaches the half-width voiced mark (ﾞ, U+FF9E) and semi-voiced mark (ﾟ, U+FF9F) to the preceding kana. Shift_JIS and most Japanese form validators count them as their own character, so `ｶﾞ` counts as 2.
- **Line breaks are normalized.** CRLF, CR, and LF each count as one line break and one UTF-8 byte.
- **Multi-code-point characters are full-width.** An emoji sequence or a letter with a combining mark never counts as half-width.
- **Shift_JIS follows the browser's table.** The byte count uses Windows-31J (CP932), the table browsers decode `shift_jis` with. It also accepts the JIS X 0208 forms that macOS and iOS input methods produce but CP932 maps elsewhere: 〜 (U+301C), − (U+2212), — (U+2014), ‖ (U+2016), ¢, £, ¬ as 2 bytes, and ¥, ‾ as 1 byte.

## 原稿用紙 pages

A standard manuscript page has 20 rows of 20 cells (400 cells).

```ts
import { genkoPages, splitCharacters } from "mojisu";

genkoPages(splitCharacters("はじめに\n本文"));
// { rows: 2, layoutPages: 1, simplePages: 1 }
```

- `simplePages` is characters divided by 400, rounded up. Use it for limits written as "N 枚以内" that only care about volume.
- `layoutPages` ends the row at each line break, the way handwritten paragraphs do. A line break right after a full row doesn't add an empty row.

Limits: one character always takes one cell. mojisu applies no 禁則処理 (line-breaking rules that keep punctuation off the start of a row) and adds no paragraph indent. Real manuscripts can run slightly longer than `layoutPages`.

## API

| Export | Description |
|---|---|
| `countText(text)` | Every count above, in one pass |
| `splitCharacters(text)` | Array of characters by the rules above. Line breaks become `"\n"` |
| `normalizeLineBreaks(text)` | CRLF and CR to LF |
| `isHalfWidth(char)`, `isSpace(char)`, `isLineBreak(char)` | Classify one item from `splitCharacters` |
| `utf8ByteLength(text)` | UTF-8 bytes with normalized line breaks |
| `shiftJisByteLength(chars)` | `{ bytes, unencodable }` for an array from `splitCharacters` |
| `genkoPages(chars)` | `{ rows, layoutPages, simplePages }` for an array from `splitCharacters` |
| `GENKO_CELLS_PER_ROW`, `GENKO_ROWS_PER_PAGE`, `GENKO_CELLS_PER_PAGE` | 20, 20, 400 |
| `UnsupportedRuntimeError` | Thrown when the runtime lacks a required feature |

The Shift_JIS table builds once, on the first call that needs it, by decoding every valid Shift_JIS byte sequence. Later calls reuse it.

## License

MIT

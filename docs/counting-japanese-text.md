# Why "👨‍👩‍👧".length is 8, and how to count Japanese text the way forms do

Paste a family emoji into a JavaScript console and ask for its length:

```js
"👨‍👩‍👧".length; // 8
```

A reader sees one character. JavaScript reports 8. If your form has a 140-character limit, that difference decides whether a user's text is accepted.

This post covers why the numbers disagree, how to get the count a reader expects, and the extra rules that apply when the text is Japanese.

## Three ways to count one emoji

JavaScript strings are sequences of UTF-16 code units. `length` counts those units, not characters.

The family emoji is three people joined by two invisible zero-width joiners (ZWJ). Each person is outside the Basic Multilingual Plane, so each takes two code units:

| Method | Result | What it counts |
|---|---|---|
| `"👨‍👩‍👧".length` | 8 | UTF-16 code units: 3 people × 2, plus 2 joiners |
| `[..."👨‍👩‍👧"].length` | 5 | Code points: 3 people plus 2 joiners |
| `Intl.Segmenter` | 1 | Grapheme clusters: what a reader sees |

```js
const graphemes = (text) =>
  [...new Intl.Segmenter("ja", { granularity: "grapheme" }).segment(text)].length;

graphemes("👨‍👩‍👧"); // 1
graphemes("🇯🇵");     // 1 (a flag is two regional indicators)
"🇯🇵".length;         // 4
```

The same problem hits Japanese text without any emoji. The kanji 𠮷, used in some family names, sits outside the Basic Multilingual Plane:

```js
"𠮷".length;        // 2
graphemes("𠮷");    // 1
```

So rule one: **count grapheme clusters with `Intl.Segmenter`, not `length`.** It ships in current browsers and in Node.

## Where `Intl.Segmenter` is still wrong for Japanese

Grapheme clusters match what a reader sees. Japanese forms don't always count what a reader sees.

### Half-width sound marks

Half-width katakana writes a voiced sound as two characters: ｶ followed by the voiced mark ﾞ. Unicode treats the mark as part of the previous character, so the segmenter returns 1:

```js
graphemes("ｶﾞ"); // 1
```

But Shift_JIS, the legacy encoding behind many Japanese systems, stores ﾞ as its own byte. Systems built on it count ｶﾞ as 2. A name field such as ﾔﾏﾀﾞ ﾀﾛｳ (a common way to enter a name in katakana) then counts differently depending on which rule the server uses.

### Byte limits

Many Japanese systems limit fields in bytes, not characters. The byte count depends on the encoding:

```js
new TextEncoder().encode("こんにちは").length; // 15 (UTF-8, 3 bytes each)
```

The same five characters are 10 bytes in Shift_JIS, 2 per character. Half-width katakana is 1 byte each. An emoji can't be encoded in Shift_JIS at all.

The browser can decode Shift_JIS with `TextDecoder`, but it has no Shift_JIS encoder. To count Shift_JIS bytes, you need a mapping table.

### Full-width and half-width counts

Some forms count a full-width character as 2 and a half-width character as 1. To apply it, you need to classify every character. ASCII and half-width katakana (U+FF61 to U+FF9F) are half-width. Most other characters are full-width.

### Line breaks

A textarea can submit a line break as CRLF, which is two code units. Most people expect one line break to count as one character:

```js
"a\r\nb".length;      // 4
graphemes("a\r\nb");  // 3 (CRLF is one grapheme cluster)
```

### Manuscript paper

Japanese schools and some essay contests set limits in 原稿用紙 (genkō yōshi) pages: manuscript paper with 20 rows of 20 cells, 400 per page. A text of 401 characters fills 2 pages. If each paragraph starts a new row, a text can need more pages than its character count suggests.

## Putting it together

mojisu applies these rules in one call:

```js
import { countText } from "mojisu";

countText("山田　太郎\r\nﾔﾏﾀﾞ ﾀﾛｳ");
// {
//   total: 14, withoutLineBreaks: 13, withoutSpaces: 11,
//   fullWidth: 5, halfWidth: 8, lines: 2,
//   utf8Bytes: 38, shiftJisBytes: 19, shiftJisUnencodable: 0,
//   genko: { rows: 2, layoutPages: 1, simplePages: 1 }
// }
```

The input has a full-width space, a CRLF, and half-width katakana with a voiced mark. A few things to notice:

- `total` is 14. The CRLF counts as one line break, and ﾀﾞ counts as 2, matching Shift_JIS.
- `withoutSpaces` drops both the full-width space (U+3000) and the half-width space.
- `shiftJisBytes` is 19: 5 full-width characters at 2 bytes, 8 half-width characters at 1 byte, and 1 byte for the line break, which `countText` normalizes from CRLF to LF first.

It runs entirely in the caller's runtime and makes no network requests. It needs `Intl.Segmenter` and a `TextDecoder` that supports `shift_jis`. See the [README](../README.md) for every field and the exact counting rules.

If you'd rather see it without installing anything, [mojisu.net](https://mojisu.net) is a free counter built on the library. Text stays in your browser.

## Checklist for your own length limits

- Count with `Intl.Segmenter`, never `length`, when a limit is shown to users.
- Normalize CRLF and CR to LF before counting.
- If the backend stores Shift_JIS or limits bytes, count bytes in that encoding, not UTF-8.
- Decide how half-width voiced marks count, and use the same rule on the client and the server.
- Tell users which rule you use. "140 characters" means different things to different systems.

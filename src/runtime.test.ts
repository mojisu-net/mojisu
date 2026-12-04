import { afterEach, describe, expect, it, vi } from "vitest";

// Each test imports fresh modules, because the library caches the segmenter
// and the Shift_JIS table after first use.
async function freshLibrary() {
  vi.resetModules();
  return import("./index.js");
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("runtime support", () => {
  it("imports without touching Intl.Segmenter or TextDecoder", async () => {
    vi.stubGlobal("Intl", { ...Intl, Segmenter: undefined });
    vi.stubGlobal("TextDecoder", undefined);
    await expect(freshLibrary()).resolves.toBeDefined();
  });

  it("names Intl.Segmenter when the runtime lacks it", async () => {
    vi.stubGlobal("Intl", { ...Intl, Segmenter: undefined });
    const { splitCharacters, UnsupportedRuntimeError } = await freshLibrary();
    expect(() => splitCharacters("a")).toThrow(UnsupportedRuntimeError);
    expect(() => splitCharacters("a")).toThrow(/Intl\.Segmenter/);
  });

  it("names the shift_jis decoder when the runtime lacks it", async () => {
    class NoShiftJisDecoder {
      constructor(label?: string) {
        throw new RangeError(`unsupported encoding: ${label ?? ""}`);
      }
    }
    vi.stubGlobal("TextDecoder", NoShiftJisDecoder);
    const { shiftJisByteLength, UnsupportedRuntimeError } = await freshLibrary();
    expect(() => shiftJisByteLength(["a"])).toThrow(UnsupportedRuntimeError);
    expect(() => shiftJisByteLength(["a"])).toThrow(/shift_jis/);
  });

  it("still counts graphemes when only the shift_jis decoder is missing", async () => {
    class NoShiftJisDecoder {
      constructor() {
        throw new RangeError("unsupported encoding");
      }
    }
    vi.stubGlobal("TextDecoder", NoShiftJisDecoder);
    const { splitCharacters } = await freshLibrary();
    expect(splitCharacters("日本")).toEqual(["日", "本"]);
  });
});

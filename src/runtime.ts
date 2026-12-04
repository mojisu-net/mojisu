// Creates the platform objects the library needs, on first use, with a clear
// error when the runtime lacks them. Node builds with small ICU, and some older
// browsers, are missing one or both.

/** Thrown when the runtime lacks a platform feature the library needs. */
export class UnsupportedRuntimeError extends Error {
  constructor(feature: string, cause?: unknown) {
    super(
      `mojisu needs ${feature}, which this runtime does not provide. ` +
        "Use Node 18 or later with full ICU (the default build), or a current browser.",
      { cause },
    );
    this.name = "UnsupportedRuntimeError";
  }
}

export function createGraphemeSegmenter(): Intl.Segmenter {
  if (typeof Intl === "undefined" || typeof Intl.Segmenter !== "function") {
    throw new UnsupportedRuntimeError("Intl.Segmenter");
  }
  return new Intl.Segmenter("ja", { granularity: "grapheme" });
}

export function createShiftJisDecoder(): TextDecoder {
  const feature = 'a TextDecoder that supports "shift_jis"';
  if (typeof TextDecoder !== "function") throw new UnsupportedRuntimeError(feature);
  try {
    return new TextDecoder("shift_jis", { fatal: true });
  } catch (error) {
    throw new UnsupportedRuntimeError(feature, error);
  }
}

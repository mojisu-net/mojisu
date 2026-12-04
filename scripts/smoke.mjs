// Checks the built package on old Node versions, where the test tools don't run.
// Usage: node scripts/smoke.mjs (after npm run build)
import assert from "node:assert/strict";
import { countText, splitCharacters } from "../dist/index.js";

assert.deepEqual(countText("こんにちは　世界！\nHello 👨‍👩‍👧"), {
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
assert.equal(splitCharacters("ｶﾞ").length, 2);

console.log(`mojisu smoke test passed on Node ${process.versions.node}`);

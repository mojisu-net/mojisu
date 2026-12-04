// The README promises that counting never leaves the caller's runtime.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SOURCE_DIR = new URL(".", import.meta.url).pathname;
const NETWORK_CALL = /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|\bimport\s*\(/;

describe("library source", () => {
  it("makes no network calls and no dynamic imports", () => {
    const offenders = readdirSync(SOURCE_DIR)
      .filter((name) => name.endsWith(".ts") && !name.endsWith(".test.ts"))
      .filter((name) => NETWORK_CALL.test(readFileSync(join(SOURCE_DIR, name), "utf8")));
    expect(offenders).toEqual([]);
  });
});

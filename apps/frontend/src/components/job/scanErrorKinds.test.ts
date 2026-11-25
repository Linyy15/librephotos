/** A scan job's failures by kind (#123): the page groups them instead of listing a wall of text. */
import { describe, expect, it } from "vitest";
import { scanErrorCounts } from "./scanErrorKinds";

describe("scanErrorCounts", () => {
  it("reads the backend's per-kind counts in the order the page shows them", () => {
    expect(scanErrorCounts({ error_kinds: { retry: 1, unreadable: 3, missing: 1 } })).toEqual([
      { kind: "unreadable", count: 3 },
      { kind: "missing", count: 1 },
      { kind: "retry", count: 1 },
    ]);
  });

  it("leaves out a kind with no failures", () => {
    expect(scanErrorCounts({ error_kinds: { unsupported: 2, missing: 0 } })).toEqual([
      { kind: "unsupported", count: 2 },
    ]);
  });

  it("says nothing for a job from a server that has no counts", () => {
    expect(scanErrorCounts({ error_count: 4, errors: ["a.jpg: denied"] })).toEqual([]);
    expect(scanErrorCounts(null)).toEqual([]);
    expect(scanErrorCounts(undefined)).toEqual([]);
  });

  it("ignores a value that is not a count", () => {
    expect(scanErrorCounts({ error_kinds: { missing: "many", unreadable: 1 } })).toEqual([
      { kind: "unreadable", count: 1 },
    ]);
    expect(scanErrorCounts({ error_kinds: ["missing"] })).toEqual([]);
  });
});

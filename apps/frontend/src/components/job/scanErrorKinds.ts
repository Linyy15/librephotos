/**
 * A scan job's failures by kind (#123): the backend counts them in
 * `result.error_kinds` as `missing`, `unsupported`, `unreadable` and `retry`, so
 * the job page can say "3 unreadable, 1 missing" instead of showing a wall of
 * error text. The flat `errors` list is still what a reader opens for detail.
 */
import type { ParseKeys } from "i18next";

/** The four kinds, in the order the page shows them: what the user can act on first. */
export const SCAN_ERROR_KINDS = ["unreadable", "missing", "unsupported", "retry"] as const;

export type ScanErrorKind = (typeof SCAN_ERROR_KINDS)[number];

/** The key of the sentence that explains one kind. */
export const SCAN_ERROR_KIND_KEYS: Readonly<Record<ScanErrorKind, ParseKeys>> = {
  unreadable: "joblist.errorkinds.unreadable",
  missing: "joblist.errorkinds.missing",
  unsupported: "joblist.errorkinds.unsupported",
  retry: "joblist.errorkinds.retry",
};

/** One kind with how many failures it holds; unknown kinds are dropped. */
export type ScanErrorCount = Readonly<{ kind: ScanErrorKind; count: number }>;

/** A count the server sent, or 0 for anything else (an older server sends no counts at all). */
function countOf(entry: unknown): number {
  return typeof entry === "number" && Number.isFinite(entry) ? entry : 0;
}

/**
 * The failures of a job by kind, from `result.error_kinds`. A job from an older
 * server has no counts and answers an empty list, which the page reads as "no
 * breakdown".
 */
export function scanErrorCounts(result: Record<string, unknown> | null | undefined): ScanErrorCount[] {
  const raw: unknown = result?.error_kinds;
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return [];
  }
  const counts: ScanErrorCount[] = [];
  for (const kind of SCAN_ERROR_KINDS) {
    const count = countOf(Object.entries(raw).find(([name]) => name === kind)?.[1]);
    if (count > 0) {
      counts.push({ kind, count });
    }
  }
  return counts;
}

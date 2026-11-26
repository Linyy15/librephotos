import type { ParseKeys, TFunction } from "i18next";

/**
 * The main library's sort (1.6.0.25). "date" is the timeline as it has always
 * been: the days, newest first or oldest first per the user's photo order. The
 * other two leave the days for one flat grid of the same photos, ordered by
 * file size or video length across the whole library, which no date-grouped
 * list can give (the old Largest files page).
 *
 * The sort is a view of the timeline, not part of its saved filter: it lives in
 * the URL only (`?sort=size&desc=false`), so it never changes the user's
 * default filter and a bookmark keeps it.
 */
export type TimelineSortKey = "date" | "size" | "length";

export type TimelineSort = Readonly<{
  key: TimelineSortKey;
  /** Largest/longest first (true, the default) or smallest/shortest first. */
  descending: boolean;
}>;

export const DEFAULT_TIMELINE_SORT: TimelineSort = { key: "date", descending: true };

export type TimelineSortSearch = { sort?: TimelineSortKey; desc?: boolean };

export function isTimelineSortKey(value: unknown): value is TimelineSortKey {
  return value === "date" || value === "size" || value === "length";
}

// TanStack Router JSON-parses search values, so ?desc=false arrives as a
// boolean; a hand-typed "false" string is accepted too.
function asBoolean(value: unknown): boolean | undefined {
  if (value === true || value === "true") return true;
  if (value === false || value === "false") return false;
  return undefined;
}

/** Route `validateSearch` for "/": unknown sort keys and values are dropped. */
export function validateSortSearch(search: Record<string, unknown>): TimelineSortSearch {
  const result: TimelineSortSearch = {};
  if (isTimelineSortKey(search.sort)) result.sort = search.sort;
  const desc = asBoolean(search.desc);
  if (desc !== undefined) result.desc = desc;
  return result;
}

/** The sort in effect: the default when the URL does not say. */
export function resolveTimelineSort(search: TimelineSortSearch): TimelineSort {
  return {
    key: search.sort ?? DEFAULT_TIMELINE_SORT.key,
    descending: search.desc ?? DEFAULT_TIMELINE_SORT.descending,
  };
}

/** Whether the timeline is in its default day view. */
function isDefaultTimelineSort(sort: TimelineSort): boolean {
  return sort.key === DEFAULT_TIMELINE_SORT.key;
}

// The URL params that make `sort` the current view; none for the default, so a
// plain "/" stays plain.
export function sortSearchFor(sort: TimelineSort): TimelineSortSearch {
  if (isDefaultTimelineSort(sort)) return {};
  return { sort: sort.key, desc: sort.descending };
}

/** The `order_by` the flat list is asked for, or null in the default day view. */
export function sortOrderBy(sort: TimelineSort): "size" | "video_length" | "exif_timestamp" | null {
  switch (sort.key) {
    case "date":
      return null;
    case "size":
      return "size";
    case "length":
      return "video_length";
  }
}

/** The sort's name in the sort control: Date, File size, Duration. */
export function sortKeyLabel(key: TimelineSortKey, t: TFunction): string {
  switch (key) {
    case "date":
      return t("timelinefilter.sort.date");
    case "size":
      return t("timelinefilter.sort.size");
    case "length":
      return t("timelinefilter.sort.length");
  }
}

// The direction's name for each sort, by key, so no default hides a missing one.
const DIRECTION_KEYS: Record<Exclude<TimelineSortKey, "date">, { desc: ParseKeys; asc: ParseKeys }> = {
  size: { desc: "timelinefilter.sort.largest", asc: "timelinefilter.sort.smallest" },
  length: { desc: "timelinefilter.sort.longest", asc: "timelinefilter.sort.shortest" },
};

/** "Largest first", "Shortest first"; empty for the day view, which has no direction. */
function sortDirectionLabel(sort: TimelineSort, t: TFunction): string {
  if (sort.key === "date") return "";
  const keys = DIRECTION_KEYS[sort.key];
  return t(sort.descending ? keys.desc : keys.asc);
}

/** The two direction options of the control, in the order it shows them. */
export function sortDirectionOptions(sort: TimelineSort, t: TFunction): { value: "desc" | "asc"; label: string }[] {
  if (sort.key === "date") return [];
  const keys = DIRECTION_KEYS[sort.key];
  return [
    { value: "desc", label: t(keys.desc) },
    { value: "asc", label: t(keys.asc) },
  ];
}

/**
 * The line under the counter saying how the flat list is ordered ("Sorted by
 * file size, largest first"), or null in the day view.
 */
export function describeTimelineSort(sort: TimelineSort, t: TFunction): string | null {
  if (sort.key === "date") return null;
  const what = `${sortKeyLabel(sort.key, t)}, ${sortDirectionLabel(sort, t)}`;
  return t("timelinefilter.summary.sortedby", { what });
}

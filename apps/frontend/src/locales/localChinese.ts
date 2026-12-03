import { deepMerge } from "../util/helpers";
import gaps from "./localChineseGaps.json";
import legacy from "./localChineseLegacy.json";
import { overlayPart1 } from "./localChineseOverlay";
import { overlayPart2 } from "./localChineseOverlay2";

/** A locale bundle: a tree whose leaves are translation strings. */
type LocaleTree = { [key: string]: LocaleTree | string };

function isLocaleTree(value: unknown): value is LocaleTree {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  return Object.values(value).every(child => typeof child === "string" || isLocaleTree(child));
}

/** Preserve the existing Windows translations without changing the community locale files. */
export function localChinese(upstream: unknown): LocaleTree {
  // The upstream bundle arrives as unknown data: a bundle that is not a tree
  // of strings is dropped, and the local words stand on their own.
  const resource = isLocaleTree(upstream) ? upstream : {};
  const merged = deepMerge(legacy, resource, overlayPart1, overlayPart2, gaps);
  return isLocaleTree(merged) ? merged : {};
}

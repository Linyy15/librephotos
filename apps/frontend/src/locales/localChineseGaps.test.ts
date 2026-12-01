import { describe, expect, it } from "vitest";
import en from "./en/translation.json";
import { localChinese } from "./localChinese";
import gaps from "./localChineseGaps.json";
import zh from "./zh_Hans/translation.json";

type Tree = { [key: string]: Tree | string };

function flat(tree: Tree, prefix = ""): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") {
      out[path] = value;
    } else {
      Object.assign(out, flat(value, path));
    }
  }
  return out;
}

describe("the words added for the pages this build brings in", () => {
  it("are all in the merged bundle, and none of them is still English", () => {
    const merged = flat(localChinese(zh as unknown) as Tree);
    const english = flat(en as Tree);
    const words = flat(gaps as Tree);
    const missing = Object.keys(words).filter(key => !(key in merged));
    // A placeholders' name is not translated, so strip the placeholders before
    // asking whether any English word is left.
    const untranslated = Object.keys(words).filter(key => {
      const text = (merged[key] ?? "").replace(/\{\{\w+\}\}/g, "");
      return merged[key] === english[key] && /[A-Za-z]{2,}/.test(text);
    });
    expect({ missing, untranslated }).toEqual({ missing: [], untranslated: [] });
  });
});

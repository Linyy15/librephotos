// AGENTS.md: i18next language codes can carry an underscore ("pt_BR", "zh_Hans"), which Intl
// rejects: handed straight to an Intl constructor or a toLocale* method, it throws, and the page
// with it. That is what the old Windows hot patch papered over by proxying every Intl entry
// point; the native fix is at the call sites, each of which goes through intlLocale(),
// useFormatLocale() or i18nResolvedLanguage(). This test keeps a raw i18next tag out of those
// argument lists again.
import { describe, expect, it } from "vitest";

const globbed = import.meta.glob<string>(
  [
    "/src/**/*.{ts,tsx}",
    "!/src/**/*.test.{ts,tsx}",
    "!/src/**/*.test-utils.{ts,tsx}",
    "!/src/__repro__/**",
    "!/src/setupTests.ts",
    "!/src/routeTree.gen.ts",
  ],
  { query: "?raw", import: "default", eager: true }
);

// `new Intl.NumberFormat(i18n.language)`, `.toLocaleString(i18n.resolvedLanguage)`: an i18next
// tag where only a BCP-47 locale belongs. A util that takes the tag and sanitises it itself
// (intlLocale(i18n.language)) is the fix, not a violation.
const RAW_I18NEXT_TAG =
  /\bnew\s+Intl\.\w+\(\s*i18n\.(?:language|resolvedLanguage)\b|\.toLocale(?:String|DateString|TimeString|NumberString|LowerCase|UpperCase)\(\s*i18n\.(?:language|resolvedLanguage)\b/;

describe("Intl entry points take a locale, not an i18next tag", () => {
  it("no source hands i18n.language or i18n.resolvedLanguage straight to Intl", () => {
    const offenders = Object.entries(globbed)
      .filter(([, source]) => RAW_I18NEXT_TAG.test(source))
      .map(([path]) => path);
    expect(
      offenders,
      "Go through intlLocale() (util/formatCount), useFormatLocale() or i18nResolvedLanguage(): an i18next tag like zh_Hans throws in Intl"
    ).toEqual([]);
  });
});

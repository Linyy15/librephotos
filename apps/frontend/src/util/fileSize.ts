import { numberFormatter } from "./formatCount";

// Decimal units (1 kB = 1000 bytes), the ones Intl can name in every language.
const UNITS = ["byte", "kilobyte", "megabyte", "gigabyte", "terabyte", "petabyte"] as const;
const STEP = 1000;
// Three significant digits: "512 kB", "26.4 MB", "8.42 MB", "1.5 GB".
const DIGITS = 3;

/** The unit a size is shown in: the largest one it has at least 1 of, after rounding. */
function unitIndex(bytes: number): number {
  let index = 0;
  let value = bytes;
  // 999,960 bytes rounds to "1,000 kB": show it as "1 MB" instead.
  while (index < UNITS.length - 1 && Number(value.toPrecision(DIGITS)) >= STEP) {
    value /= STEP;
    index += 1;
  }
  return index;
}

/**
 * A file or storage size in the UI language, with its localized unit:
 * 8_420_000 -> "8.42 MB" (en), "8,42 MB" (de), "8,42 Mo" (fr).
 */
export function formatFileSize(bytes: number, locale: string): string {
  const size = Math.max(0, bytes);
  const index = unitIndex(size);
  const unit = UNITS[index] ?? "byte";
  return numberFormatter(locale, `size:${unit}`, {
    style: "unit",
    unit,
    unitDisplay: "short",
    maximumSignificantDigits: DIGITS,
  }).format(size / STEP ** index);
}

// The one-letter units of the compact form: the SI symbols, without a locale.
const COMPACT_UNITS = ["B", "k", "M", "G", "T", "P"] as const;

/** A compact value: whole below 100 ("512", "17"), two digits above it ("2.8"). */
function compactValue(value: number): number {
  return value >= 100 ? Math.round(value) : Number(value.toPrecision(2));
}

/**
 * The shortest size that still tells two files apart, for a tile badge in a
 * grid whose tiles can be 36px wide (1.6.0.28): 17_200_000_000 -> "17G",
 * 2_770_000_000 -> "2.8G", 512_000 -> "512k". At most four characters, no
 * space, an SI letter: that fits the narrowest tile, where "17.2 GB" was
 * clipped to "7 GB" (a wrong number is worse than a coarse one). Assistive
 * tech and the tooltip get the full localized size instead.
 */
export function compactFileSize(bytes: number): string {
  const size = Math.max(0, bytes);
  let index = 0;
  let value = size;
  // Rounded first, so 999_960 bytes reads "1M" and not "1,000k".
  while (index < COMPACT_UNITS.length - 1 && compactValue(value) >= STEP) {
    value /= STEP;
    index += 1;
  }
  return `${compactValue(value)}${COMPACT_UNITS[index] ?? "B"}`;
}

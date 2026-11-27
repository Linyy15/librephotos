import { useMemo } from "react";
import type { PigSettings } from "./types";

/**
 * Memoises Pig's settings so a settings object built inline in a render does not become a new one
 * on the next render: the layout recomputes from it (`getUpdatedImageLayout`), and Pig re-lays the
 * whole grid out whenever it changes identity.
 *
 * Every field Pig applies a default to is already defaulted when it arrives here, so the input
 * and the output are the same shape.
 */
export function usePigSettings(settings: PigSettings): PigSettings {
  const {
    gridGap,
    bgColor,
    primaryImageBufferHeight,
    secondaryImageBufferHeight,
    expandedSize,
    thumbnailSize,
    groupByDate,
    breakpoint,
    groupGapSm,
    groupGapLg,
    headerSize,
    gridLayout,
  } = settings;
  return useMemo(
    () => ({
      gridGap,
      bgColor,
      primaryImageBufferHeight,
      secondaryImageBufferHeight,
      expandedSize,
      thumbnailSize,
      groupByDate,
      breakpoint,
      groupGapSm,
      groupGapLg,
      headerSize,
      gridLayout,
    }),
    [
      gridGap,
      bgColor,
      primaryImageBufferHeight,
      secondaryImageBufferHeight,
      expandedSize,
      thumbnailSize,
      groupByDate,
      breakpoint,
      groupGapSm,
      groupGapLg,
      headerSize,
      gridLayout,
    ]
  );
}

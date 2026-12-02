import { PREVIEW_INTENT_MS, useHoverPreview } from "../../../../hooks/useVideoHoverPreview";

/** Kept for the tile's callers: the wait before a preview starts. */
export const PREVIEW_DELAY_MS = PREVIEW_INTENT_MS;

/**
 * Whether a video tile previews (#2026, 1.7.0.12): the shared hover preview, which waits for the
 * pointer to rest, skips touch and `prefers-reduced-motion`, and starts on keyboard focus too.
 */
export const useClipPreview = useHoverPreview;

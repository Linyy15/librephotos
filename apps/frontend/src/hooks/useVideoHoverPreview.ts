import { useReducedMotion } from "@mantine/hooks";
import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";

/** How long the pointer rests before a clip starts, so passing over a row loads nothing. */
export const PREVIEW_INTENT_MS = 250;

/** How much of a video a preview plays before it returns to the first frame. */
export const PREVIEW_SECONDS = 3;

// At most one clip plays at a time: a second one stops the first, so moving along a row does not
// leave several decoders running (and several soundless clips racing each other).
let playing: HTMLVideoElement | null = null;

/** Start `element` from its first frame, stopping whatever was previewing before it. */
export function previewPlay(element: HTMLVideoElement): void {
  if (playing !== null && playing !== element) {
    previewStop(playing);
  }
  playing = element;
  element.muted = true;
  if (element.currentTime !== 0) {
    element.currentTime = 0;
  }
  void element.play().catch(() => {
    /* a play() the browser refuses is not a failed video */
  });
}

/** Pause and return to the first frame, so the tile shows the still it showed before. */
export function previewStop(element?: HTMLVideoElement | null): void {
  const target = element ?? playing;
  if (target === null) return;
  target.pause();
  if (target.currentTime !== 0) {
    target.currentTime = 0;
  }
  if (playing === target) {
    playing = null;
  }
}

/** Call from `timeupdate`: the preview's three seconds are up. */
export function previewTick(element: HTMLVideoElement): void {
  if (element.currentTime >= PREVIEW_SECONDS) {
    previewStop(element);
  }
}

/** `previewTick` as a handler, so a clip can spread it. */
export function previewTimeUpdate(event: React.SyntheticEvent<HTMLVideoElement>): void {
  previewTick(event.currentTarget);
}

type PreviewHandlers = Required<
  Pick<React.DOMAttributes<HTMLElement>, "onPointerEnter" | "onPointerLeave" | "onFocus" | "onBlur">
>;

// A tap focuses the button too; only keyboard focus starts a preview, as hover does for a mouse.
function isKeyboardFocus(target: EventTarget): boolean {
  try {
    return target instanceof Element && target.matches(":focus-visible");
  } catch {
    return false;
  }
}

/**
 * Whether a video should preview: after the pointer rests on it for `PREVIEW_INTENT_MS`, or while
 * it has keyboard focus, until the pointer leaves or focus moves out. Touch never previews (a tap
 * opens the lightbox), and neither does anything with `prefers-reduced-motion`.
 */
export function useHoverPreview(enabled: boolean): { previewing: boolean; handlers: PreviewHandlers } {
  const reducedMotion = useReducedMotion();
  const active = enabled && !reducedMotion;
  const [previewing, setPreviewing] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  const start = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setPreviewing(true), PREVIEW_INTENT_MS);
  }, []);
  const stop = useCallback(() => {
    window.clearTimeout(timer.current);
    setPreviewing(false);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (!active) stop();
  }, [active, stop]);

  const handlers: PreviewHandlers = {
    onPointerEnter: event => {
      if (active && event.pointerType !== "touch") start();
    },
    onPointerLeave: stop,
    onFocus: event => {
      if (active && isKeyboardFocus(event.target)) start();
    },
    onBlur: event => {
      if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) stop();
    },
  };

  return { previewing: active && previewing, handlers };
}

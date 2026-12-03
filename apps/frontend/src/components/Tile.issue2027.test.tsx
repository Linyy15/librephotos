/**
 * Repro for https://github.com/LibrePhotos/librephotos/issues/2027
 * "Album cover tiles autoplay and loop every video cover"
 *
 * `components/Tile.tsx` backs the album, people, things and places covers and
 * the cover picker. It rendered a video cover with `autoPlay muted loop`, so
 * every such cover ran a media player for as long as the page was open -- with
 * several of them, that many decoders at once.
 *
 * This is the same class of problem #970 had in the photo *grid* tile
 * (`react-pig/components/Tile/Tile.tsx`, fixed in #2018): no preload hint, and
 * nothing released the media element on unmount.
 */
import { MantineProvider } from "@mantine/core";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { PREVIEW_INTENT_MS } from "../hooks/useVideoHoverPreview";
import { defined } from "../util/defined.test-utils";
import { Tile } from "./Tile";

// React synthesises enter/leave from pointerover/pointerout.
function pointer(type: string, fallback: "pointerenter" | "pointerleave"): Event {
  if (typeof PointerEvent === "function") {
    return new PointerEvent(type, { bubbles: true, pointerType: "mouse" });
  }
  return new MouseEvent(fallback, { bubbles: true });
}

beforeAll(() => {
  // jsdom implements none of these, and the component calls all three.
  HTMLMediaElement.prototype.pause = () => {};
  HTMLMediaElement.prototype.load = () => {};
  HTMLMediaElement.prototype.play = () => Promise.resolve();
  // MantineProvider reads it on mount; jsdom has no matchMedia.
  window.matchMedia = (query: string): MediaQueryList => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  });
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
});

let container: HTMLDivElement | null = null;
let root: ReturnType<typeof createRoot> | null = null;

function renderCovers(count: number) {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    defined(root).render(
      <>
        {Array.from({ length: count }, (_, i) => (
          <Tile key={i} video width={200} height={200} image_hash={`videohash${i}`} />
        ))}
      </>
    );
  });
  return container;
}

afterEach(() => {
  if (root && container) {
    act(() => defined(root).unmount());
    container.remove();
  }
  root = null;
  container = null;
  vi.restoreAllMocks();
});

describe("issue 2027: album cover tiles autoplay and loop", () => {
  it("does not autoplay a video cover", () => {
    const covers = renderCovers(12);
    const videos = Array.from(covers.querySelectorAll("video"));

    expect(videos).toHaveLength(12);
    expect(videos.some(video => video.hasAttribute("autoplay"))).toBe(false);
    expect(videos.every(video => video.autoplay === false)).toBe(true);
  });

  it("tells the browser not to preload whole video clips", () => {
    const covers = renderCovers(12);
    const videos = Array.from(covers.querySelectorAll("video"));

    // "none" since the still became the poster (2026-12-04): a cover fetches nothing until the
    // pointer rests on it. "auto" would fetch a whole clip for every cover on the page.
    expect(videos.every(video => video.getAttribute("preload") === "none")).toBe(true);
  });

  it("plays once the pointer has rested, and stops again on leave", () => {
    vi.useFakeTimers();
    const covers = renderCovers(1);
    const video = defined(covers.querySelector("video"));
    const play = vi.spyOn(video, "play").mockResolvedValue(undefined);
    const pause = vi.spyOn(video, "pause");

    act(() => {
      video.dispatchEvent(pointer("pointerover", "pointerenter"));
    });
    // Passing over the cover is not a preview: nothing plays before the pointer rests.
    expect(play).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(PREVIEW_INTENT_MS + 10);
    });
    expect(play).toHaveBeenCalled();

    act(() => {
      video.dispatchEvent(pointer("pointerout", "pointerleave"));
    });
    expect(pause).toHaveBeenCalled();
    expect(video.currentTime).toBe(0);
    vi.useRealTimers();
  });

  it("plays while the surrounding link has keyboard focus", () => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => {
      defined(root).render(
        <a href="/album/things/1">
          <Tile video width={200} height={200} image_hash="videohash" />
        </a>
      );
    });
    const link = defined(container.querySelector("a"));
    const video = defined(container.querySelector("video"));
    const play = vi.spyOn(video, "play").mockResolvedValue(undefined);
    const pause = vi.spyOn(video, "pause");

    act(() => link.focus());
    expect(play).toHaveBeenCalled();

    act(() => link.blur());
    expect(pause).toHaveBeenCalled();
    expect(video.currentTime).toBe(0);
  });

  it("releases the media element on unmount", () => {
    const covers = renderCovers(1);
    const video = defined(covers.querySelector("video"));
    const pause = vi.spyOn(video, "pause");
    const load = vi.spyOn(video, "load");

    act(() => defined(root).unmount());
    root = null;

    expect(pause).toHaveBeenCalled();
    expect(video.getAttribute("src")).toBeNull();
    expect(load).toHaveBeenCalled();
  });

  it("still shows an image for a non-video tile", () => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => {
      // Mantine's <Image> needs the provider; the video branch does not, which
      // is why only this case is wrapped.
      defined(root).render(
        <MantineProvider>
          <Tile width={200} height={200} image_hash="stillhash" />
        </MantineProvider>
      );
    });

    expect(container.querySelector("video")).toBeNull();
    expect(container.querySelector("img")).not.toBeNull();
  });
});

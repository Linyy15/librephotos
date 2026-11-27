/**
 * A video's stored position (1.6.0.33): the offer to continue, and the
 * throttled report. The endpoint layer is faked; the player drives the clock.
 */
import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { defined } from "../../util/defined.test-utils";
import { PlaybackResumeNote } from "./PlaybackResumeNote";
import { useVideoPlayback } from "./useVideoPlayback";

const savePhotoPlayback = vi.fn<(report: { photoId: string; position: number; duration: number }) => void>();

vi.mock("../../api_client/playback/hooks", () => ({
  usePhotoPlaybackQuery: (photoId: string | undefined) => ({
    data:
      photoId === "p1"
        ? { position_seconds: 754.5, duration_seconds: 2710, updated_at: "2026-11-27T04:00:00Z" }
        : photoId === "p2"
          ? { position_seconds: 5, duration_seconds: 2710, updated_at: "2026-11-27T04:00:00Z" }
          : undefined,
  }),
  useSavePhotoPlayback: () => ({ mutate: savePhotoPlayback }),
}));

let root: Root | undefined;
let container: HTMLDivElement | undefined;

beforeEach(async () => {
  vi.clearAllMocks();
  // MantineProvider reads the colour-scheme media query on mount.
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
  await i18n.changeLanguage("en");
});

afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  container?.remove();
  root = undefined;
  container = undefined;
});

/** A video element wired the way the player wires it, driven by the hook. */
function Harness({ photoId }: Readonly<{ photoId: string | undefined }>) {
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const playback = useVideoPlayback(videoRef, photoId);
  return (
    <div>
      <video
        ref={videoRef}
        onPause={playback.onPause}
        onTimeUpdate={playback.onTimeUpdate}
        onEnded={() => playback.onEnded()}
      />
      <button type="button" onClick={playback.continueFrom} data-testid="continue" />
      {/* -1 for no offer: a number the player never offers (positions are >= 0). */}
      <span data-testid="resume">{playback.resume?.seconds ?? -1}</span>
    </div>
  );
}
async function render(photoId: string | undefined) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root?.render(
      <QueryClientProvider client={queryClient}>
        <MantineProvider env="test">
          <Harness photoId={photoId} />
        </MantineProvider>
      </QueryClientProvider>
    );
  });
  const video = defined(container.querySelector("video"));
  /** The offered seconds, or -1 when the note is not up. */
  const read = () => {
    const element = defined(container?.querySelector('[data-testid="resume"]'));
    return Number(element.textContent);
  };
  const setClock = (position: number, duration: number) => {
    Object.defineProperty(video, "currentTime", { value: position, configurable: true });
    Object.defineProperty(video, "duration", { value: duration, configurable: true });
  };
  return {
    video,
    resume: read,
    setClock,
    continueFrom: () => {
      const button = defined(container?.querySelector<HTMLButtonElement>('[data-testid="continue"]'));
      button.click();
    },
    queryClient,
  };
}

describe("the offer to continue", () => {
  it("offers a stored position worth continuing from", async () => {
    const view = await render("p1");
    expect(view.resume()).toBe(754.5);
  });

  it("offers nothing for a video effectively at its start", async () => {
    const view = await render("p2");
    expect(view.resume()).toBe(-1);
  });

  it("offers nothing without a photo id", async () => {
    const view = await render(undefined);
    expect(view.resume()).toBe(-1);
  });

  it("the continue button takes the offer away", async () => {
    const view = await render("p1");
    await act(async () => {
      view.continueFrom();
    });
    expect(view.resume()).toBe(-1);
  });
});

describe("the report", () => {
  it("keeps the stored position while the offer is still up", async () => {
    const view = await render("p1");
    view.setClock(1, 2710);
    await act(async () => {
      view.video.dispatchEvent(new Event("timeupdate"));
      view.video.dispatchEvent(new Event("pause"));
    });
    expect(savePhotoPlayback).not.toHaveBeenCalled();
  });

  it("reports the position on pause, forced past the throttle", async () => {
    const view = await render("p2");
    view.setClock(20, 2710);
    await act(async () => {
      view.video.dispatchEvent(new Event("pause"));
    });
    view.setClock(25, 2710);
    await act(async () => {
      view.video.dispatchEvent(new Event("pause"));
    });
    expect(savePhotoPlayback).toHaveBeenCalledTimes(2);
    expect(savePhotoPlayback).toHaveBeenLastCalledWith({
      photoId: "p2",
      position: 25,
      duration: 2710,
    });
  });

  it("reports at most once in a throttle window while playing", async () => {
    const view = await render("p2");
    view.setClock(0, 2710);
    await act(async () => {
      for (const position of [1, 2, 3, 4]) {
        view.setClock(position, 2710);
        view.video.dispatchEvent(new Event("timeupdate"));
      }
    });
    expect(savePhotoPlayback).toHaveBeenCalledTimes(1);
  });

  it("reports the end as the whole film", async () => {
    const view = await render("p2");
    view.setClock(2710, 2710);
    await act(async () => {
      view.video.dispatchEvent(new Event("ended"));
    });
    expect(savePhotoPlayback).toHaveBeenCalledWith({ photoId: "p2", position: 2710, duration: 2710 });
  });

  it("reports the last known position when the player goes away", async () => {
    const view = await render("p2");
    view.setClock(30, 2710);
    await act(async () => {
      view.video.dispatchEvent(new Event("pause"));
    });
    await act(async () => {
      root?.unmount();
    });
    expect(savePhotoPlayback).toHaveBeenLastCalledWith({ photoId: "p2", position: 30, duration: 2710 });
  });
});

describe("PlaybackResumeNote", () => {
  it("says where the video was last stopped and offers to continue", async () => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    let clicked = false;
    await act(async () => {
      root?.render(
        <MantineProvider env="test">
          <PlaybackResumeNote seconds={754.5} onContinue={() => (clicked = true)} />
        </MantineProvider>
      );
    });
    expect(container.textContent).toContain("Last watched at");
    const button = defined(
      [...container.querySelectorAll<HTMLButtonElement>("button")].find(b => b.textContent?.includes("Continue"))
    );
    await act(async () => {
      button.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    expect(clicked).toBe(true);
  });
});

/**
 * The converted videos' cache card (1.6.0.39): what it holds against its limit,
 * how many videos, and emptying it behind a confirmation.
 */
import { MantineProvider } from "@mantine/core";
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { defined } from "../../util/defined.test-utils";
import { formatFileSize } from "../../util/fileSize";
import { setUpMantineDom } from "../modals/confirmModal.test-utils";
import { VideoPlaybackCard } from "./VideoPlaybackCard";

const stubs = vi.hoisted(() => ({
  clear: vi.fn<(input: undefined, options?: { onSuccess?: (r: { removed: number }) => void }) => void>(),
  data: undefined as
    | {
        enabled: boolean;
        path: string;
        count: number;
        bytes: number;
        max_bytes: number;
        min_free_bytes: number;
        free_bytes: number;
        max_concurrent: number;
        in_flight: number;
      }
    | undefined,
}));

vi.mock("../../api_client/video/hooks", () => ({
  useTranscodeCacheQuery: () => ({ data: stubs.data, isPending: false }),
  useTranscodeCacheClearMutation: () => ({ mutate: stubs.clear, isPending: false }),
}));

const USER = { transcode_videos: false };
const onChange = vi.fn<(patch: { transcode_videos?: boolean }) => void>();
const CACHE = {
  enabled: true,
  path: "D:/cache",
  count: 3,
  bytes: 2 * 1024 * 1024,
  max_bytes: 10 * 1024 * 1024,
  min_free_bytes: 0,
  free_bytes: 100 * 1024 * 1024,
  max_concurrent: 1,
  in_flight: 1,
};

let container: HTMLElement;
let root: Root;

beforeAll(async () => {
  setUpMantineDom();
  await i18n.changeLanguage("en");
});

beforeEach(async () => {
  stubs.clear.mockReset();
  stubs.data = CACHE;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      <MantineProvider env="test">
        <VideoPlaybackCard user={USER} onChange={onChange} />
      </MantineProvider>
    );
  });
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

// Mantine renders its CSS variables as a <style> in the tree under env="test":
// read the leaf text of everything else.
const text = () =>
  Array.from(container.querySelectorAll<HTMLElement>("*"))
    .filter(el => el.tagName !== "STYLE" && el.children.length === 0)
    .map(el => el.textContent ?? "")
    .join(" ");

const button = (label: string) =>
  defined(
    Array.from(container.querySelectorAll<HTMLButtonElement>("button")).find(el => el.textContent === label),
    `the ${label} button`
  );

describe("the video cache card", () => {
  it("says how much the cache holds and how many videos", () => {
    expect(text()).toContain(formatFileSize(CACHE.bytes, "en"));
    expect(text()).toContain(formatFileSize(CACHE.max_bytes, "en"));
    expect(text()).toContain("3 videos");
    expect(text()).toContain("1 video is being converted now");
  });

  it("asks before emptying the cache", async () => {
    await act(async () => button("Clear cache").click());

    expect(stubs.clear).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain("Clear the converted videos?");

    const confirm = defined(document.body.querySelector('[role="dialog"]'));
    const confirmButton = Array.from(confirm.querySelectorAll<HTMLButtonElement>("button")).find(
      el => el.textContent === "Clear cache"
    );
    await act(async () => defined(confirmButton).click());

    expect(stubs.clear).toHaveBeenCalledTimes(1);
  });

  it("says so when the cache is off", async () => {
    stubs.data = { ...CACHE, enabled: false };
    await act(async () => {
      root.render(
        <MantineProvider env="test">
          <VideoPlaybackCard user={USER} onChange={onChange} />
        </MantineProvider>
      );
    });

    expect(text()).toContain(i18n.t("settings.videoCacheDisabled"));
    expect(Array.from(container.querySelectorAll("button")).some(el => el.textContent === "Clear cache")).toBe(false);
  });
});

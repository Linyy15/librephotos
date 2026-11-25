/**
 * The largest files view on a phone (1.6.0.23): the header keeps its actions on
 * the title's row, so the three filters move under the title and wrap, and the
 * five-column table becomes one row per file with the meta line.
 */
import { MantineProvider } from "@mantine/core";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { LargeFilesPage } from "./LargeFilesPage";

const stubs = vi.hoisted(() => ({ phone: false }));

vi.mock("../../api_client/largeFiles/hooks", () => ({
  useLargeFilesQuery: () => ({
    data: {
      pages: [
        {
          results: [
            {
              id: "abc123",
              image_hash: "abc123",
              name: "a very long video file name that would not fit a phone row.mp4",
              size: 2147483648,
              video: true,
              video_length: 3725,
              exif_timestamp: "2025-06-30T12:00:00Z",
              time: "2025-06-30T12:00:00Z",
              time_source: "exif",
            },
            {
              // No EXIF date: the view falls back to the file's own time and
              // says so (1.6.0.24).
              id: "def456",
              image_hash: "def456",
              name: "no exif date.mp4",
              size: 1024,
              video: true,
              video_length: 60,
              exif_timestamp: null,
              time: "2024-01-02T03:04:05Z",
              time_source: "modified",
            },
          ],
          next: null,
        },
      ],
    },
    isPending: false,
    isError: false,
    hasNextPage: false,
    isFetchingNextPage: false,
    fetchNextPage: () => Promise.resolve(),
    refetch: () => Promise.resolve({}),
    isFetching: false,
  }),
}));

let root: ReturnType<typeof createRoot>;
let container: HTMLDivElement;

beforeAll(async () => {
  // jsdom has no matchMedia, MantineProvider and useMediaQuery need it. The
  // flag decides phone or desktop layout before the page renders.
  window.matchMedia = (query: string): MediaQueryList => ({
    matches: stubs.phone && query.includes("max-width"),
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  });
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  // jsdom has no ResizeObserver either; the SegmentedControl measures its
  // options with one
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  await i18n.changeLanguage("en");
}, 60000);

async function renderPage(phone: boolean) {
  stubs.phone = phone;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      // env="test": no transitions or portals, so menus render in place
      <MantineProvider env="test">
        <LargeFilesPage />
      </MantineProvider>
    );
  });
}

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

describe("LargeFilesPage", () => {
  it("shows the table with its columns on a desktop", async () => {
    await renderPage(false);
    expect(document.querySelector("table")).not.toBeNull();
    expect(document.querySelector("a[href='/photo/abc123']")).not.toBeNull();
  });

  it("shows one row per file instead of the table on a phone", async () => {
    await renderPage(true);
    expect(document.querySelector("table")).toBeNull();
    const link = document.querySelector("a[href='/photo/abc123']");
    expect(link).not.toBeNull();
    // The row's meta line carries the table's size, length and time columns.
    expect(link?.parentElement?.textContent).toContain("2.00 GB");
    expect(link?.parentElement?.textContent).toContain("1:02:05");
    expect(link?.parentElement?.textContent).toContain("2025-06-30");
  });

  it("names a time that came from the file instead of EXIF", async () => {
    await renderPage(true);
    const link = document.querySelector("a[href='/photo/def456']");
    expect(link?.parentElement?.textContent).toContain("2024-01-02");
    // The source is named, so a fallback does not pass for a capture date.
    expect(link?.parentElement?.textContent).toContain("file time");
  });
});

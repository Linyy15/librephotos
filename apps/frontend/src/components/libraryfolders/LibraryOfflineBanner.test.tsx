/**
 * The library offline banner (#123): a folder of the library cannot be read right now — a
 * removable disk that is unplugged. The scan already leaves it out and keeps its photos
 * (api/directory_watcher/missing_guard.py); this says so, and offers to scan again once the disk
 * is back. Nothing shows while every folder can be read.
 */
import type { LibraryFolders } from "@librephotos/api-client";
import React from "react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { defined } from "../../util/defined.test-utils";
import { click, renderInMantine, setUpMantineDom } from "../modals/confirmModal.test-utils";
import { LibraryOfflineBanner } from "./LibraryOfflineBanner";

const stubs = vi.hoisted(() => ({
  folders: undefined as LibraryFolders | undefined,
  scan: vi.fn<() => void>(),
}));

vi.mock("../../api_client/user/hooks/useOwnLibraryFoldersPolling", () => ({
  useOwnLibraryFoldersPolling: () => ({ data: stubs.folders }),
}));
vi.mock("../../api_client/jobs/hooks/useScanPhotosMutation", () => ({
  useScanPhotosMutation: () => ({ mutate: stubs.scan, isPending: false }),
}));

const folders = (available: boolean[]): LibraryFolders => ({
  folders: available.map((canRead, index) => ({
    id: index === 0 ? null : index,
    path: `G:/photos/${index}`,
    kind: index === 0 ? "main" : "folder",
    available: canRead,
    photo_count: 10,
  })),
  excluded_folders: [],
});

beforeAll(async () => {
  setUpMantineDom();
  await i18n.changeLanguage("en");
});

beforeEach(() => {
  document.body.innerHTML = "";
  vi.clearAllMocks();
  stubs.folders = undefined;
});

describe("LibraryOfflineBanner", () => {
  it("stays out of the way while every folder can be read", async () => {
    stubs.folders = folders([true, true]);
    const { container } = await renderInMantine(<LibraryOfflineBanner />);
    expect(container.querySelector('[data-testid="library-offline-banner"]')).toBeNull();
  });

  it("stays out of the way before the folders have loaded", async () => {
    const { container } = await renderInMantine(<LibraryOfflineBanner />);
    expect(container.querySelector('[data-testid="library-offline-banner"]')).toBeNull();
  });

  it("says an unplugged folder is unavailable, and keeps its photos", async () => {
    stubs.folders = folders([false]);
    const { container } = await renderInMantine(<LibraryOfflineBanner />);
    const banner = container.querySelector('[data-testid="library-offline-banner"]');
    expect(banner).not.toBeNull();
    expect(banner?.textContent).toContain("A photo folder is unavailable");
    expect(banner?.textContent).toContain("G:/photos/0");
    expect(banner?.textContent).toContain("Its photos are kept");
  });

  it("counts every unavailable folder", async () => {
    stubs.folders = folders([false, false, true]);
    const { container } = await renderInMantine(<LibraryOfflineBanner />);
    const banner = container.querySelector('[data-testid="library-offline-banner"]');
    expect(banner?.textContent).toContain("2 folders cannot be read right now");
    expect(banner?.textContent).toContain("G:/photos/1");
  });

  it("scans again on the button", async () => {
    stubs.folders = folders([false]);
    const { container } = await renderInMantine(<LibraryOfflineBanner />);
    const button = defined(
      [...container.querySelectorAll("button")].find(candidate => candidate.textContent?.includes("Scan again")),
      "the Scan again button"
    );
    await click(button);
    expect(stubs.scan).toHaveBeenCalledWith();
  });
});

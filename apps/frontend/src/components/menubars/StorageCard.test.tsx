/**
 * The storage card at the bottom of the sidebar: one row per disk the library lives on, with the
 * real capacity of the photo disk. A disk that cannot be read now — an unplugged removable drive —
 * greys out with a hint instead of numbers, and before a scan directory is set the card falls
 * back to the server's own data disk, as it read it before.
 */
import type { LibraryDiskUsage } from "@librephotos/api-client";
import React from "react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { formatFileSize } from "../../util/fileSize";
import { renderInMantine, setUpMantineDom } from "../modals/confirmModal.test-utils";
import { StorageCard } from "./StorageCard";

const stubs = vi.hoisted(() => ({
  usage: undefined as LibraryDiskUsage | undefined,
  storageStats: undefined as { total_storage: number; used_storage: number; free_storage: number } | undefined,
}));

vi.mock("../../api_client/folders/hooks", () => ({
  useLibraryDiskUsageQuery: () => ({ data: stubs.usage, isLoading: stubs.usage === undefined }),
}));
vi.mock("../../api_client/server", () => ({
  useFetchStorageStatsQuery: () => ({
    data: stubs.storageStats,
    isLoading: stubs.storageStats === undefined,
  }),
}));

beforeAll(async () => {
  setUpMantineDom();
  await i18n.changeLanguage("en");
});

beforeEach(() => {
  document.body.innerHTML = "";
  vi.clearAllMocks();
  stubs.usage = undefined;
  stubs.storageStats = undefined;
});

describe("StorageCard", () => {
  it("shows each library disk with its real numbers and a usage bar", async () => {
    stubs.usage = {
      disks: [
        {
          volume: "G:",
          path: "G:/photos",
          available: true,
          total_storage: 500107862016,
          used_storage: 312345678901,
          free_storage: 187762183115,
        },
        {
          volume: "H:",
          path: "H:/videos",
          available: false,
          total_storage: null,
          used_storage: null,
          free_storage: null,
        },
      ],
    };
    const { container } = await renderInMantine(<StorageCard />);
    expect(container.textContent).toContain("Storage");
    expect(container.textContent).toContain("Disk G:");
    expect(container.textContent).toContain(
      `${formatFileSize(312345678901, "en")} of ${formatFileSize(500107862016, "en")} used`
    );
    // Only the readable disk has a bar: the unplugged one shows no numbers.
    expect(container.querySelectorAll('[role="progressbar"]')).toHaveLength(1);
  });

  it("greys an unplugged disk out with a hint and no numbers", async () => {
    stubs.usage = {
      disks: [
        {
          volume: "H:",
          path: "H:/videos",
          available: false,
          total_storage: null,
          used_storage: null,
          free_storage: null,
        },
      ],
    };
    const { container } = await renderInMantine(<StorageCard />);
    expect(container.textContent).toContain("Disk H:");
    expect(container.textContent).toContain("Disk unavailable");
    expect(container.textContent).not.toContain("GB");
    expect(container.querySelector('[role="progressbar"]')).toBeNull();
  });

  it("falls back to the server's own data disk before a scan directory is set", async () => {
    stubs.usage = { disks: [] };
    stubs.storageStats = { total_storage: 1e12, used_storage: 6e11, free_storage: 4e11 };
    const { container } = await renderInMantine(<StorageCard />);
    expect(container.textContent).toContain("Storage");
    expect(container.textContent).not.toContain("Disk G:");
    expect(container.textContent).toContain(`${formatFileSize(6e11, "en")} of ${formatFileSize(1e12, "en")} used`);
  });

  it("shows nothing but the title while the disks load", async () => {
    const { container } = await renderInMantine(<StorageCard />);
    expect(container.textContent).toContain("Storage");
    expect(container.textContent).not.toContain("Disk");
  });
});

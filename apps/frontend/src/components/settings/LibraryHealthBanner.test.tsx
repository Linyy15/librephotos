/** 库体检横幅（1.6.0.64）：只在真有缺日期的文件时出现，关一次就不再出现。 */
import { MantineProvider } from "@mantine/core";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { LibraryHealthBanner } from "./LibraryHealthBanner";

const stubs = vi.hoisted(() => ({
  undated: 2910,
  mutate: vi.fn<(arg?: object) => void>(),
}));

vi.mock("../../api_client/admin/hooks", () => ({
  useLibraryHealthQuery: () => ({
    data: {
      photos: 3234,
      videos: 3227,
      undated: stubs.undated,
      unlocated: 3234,
      without_thumbnail: 0,
      duplicates: 51,
      trash: 137,
    },
  }),
  useRecheckMetadataMutation: () => ({ mutate: stubs.mutate, isPending: false }),
}));

beforeAll(async () => {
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
  await i18n.changeLanguage("en");
});

beforeEach(() => {
  localStorage.clear();
  stubs.undated = 2910;
  stubs.mutate.mockClear();
});

async function render() {
  const container = document.createElement("div");
  document.body.appendChild(container);
  await act(async () => {
    createRoot(container).render(
      <MantineProvider env="test">
        <LibraryHealthBanner />
      </MantineProvider>
    );
  });
  return container;
}

describe("the library health banner", () => {
  it("says how many files have no capture time, and reads the metadata on one click", async () => {
    const container = await render();

    expect(container.textContent).toContain("2910 files have no capture time");
    const button = Array.from(container.querySelectorAll("button")).find(candidate =>
      candidate.textContent?.includes("Read the metadata")
    );
    if (!button) throw new Error("no button");
    await act(async () => {
      button.click();
    });

    expect(stubs.mutate).toHaveBeenCalledTimes(1);
  });

  it("stays away when every file has a date", async () => {
    stubs.undated = 0;

    const container = await render();

    expect(container.textContent ?? "").not.toContain("no capture time");
  });
});

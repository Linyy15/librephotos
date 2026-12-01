/** 覆盖率卡（1.6.0.65）：把「读到多少」变成一行行百分比。 */
import { MantineProvider } from "@mantine/core";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { beforeAll, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { coveragePercent, MetadataCoverageCard } from "./MetadataCoverageCard";

vi.mock("../../api_client/admin/hooks", () => ({
  useLibraryHealthQuery: () => ({
    data: {
      photos: 3234,
      videos: 3227,
      undated: 2910,
      unlocated: 3234,
      without_thumbnail: 0,
      duplicates: 51,
      trash: 137,
    },
  }),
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

describe("coveragePercent", () => {
  it("is a whole percentage, and zero for an empty library", () => {
    expect(coveragePercent(324, 3234)).toBe(10);
    expect(coveragePercent(0, 0)).toBe(0);
  });
});

describe("the coverage card", () => {
  it("shows how much of the library carries a date, a position and a thumbnail", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    await act(async () => {
      createRoot(container).render(
        <MantineProvider env="test">
          <MetadataCoverageCard />
        </MantineProvider>
      );
    });

    const text = container.textContent ?? "";
    expect(text).toContain("324 / 3234");
    expect(text).toContain("10%");
    expect(text).toContain("3234 / 3234");
    expect(text).toContain("100%");
  });
});

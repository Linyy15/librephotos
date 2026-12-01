/** 离线提示只在「浏览器说离线 且 服务器确实联系不上」时出现（1.6.0.72）。 */
import { MantineProvider } from "@mantine/core";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { PhoneNotices } from "./PhoneNotices";

const stubs = vi.hoisted(() => ({
  navigatorOnline: false,
  settingsFailed: false,
}));

vi.mock("@mantine/hooks", async importOriginal => ({
  ...(await importOriginal<typeof import("@mantine/hooks")>()),
  useNetwork: () => ({ online: stubs.navigatorOnline }),
  useMediaQuery: () => false,
}));
vi.mock("../../api_client/settings/hooks", () => ({
  useGetSettingsQuery: () => ({ isError: stubs.settingsFailed, data: undefined }),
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
  stubs.navigatorOnline = false;
  stubs.settingsFailed = false;
});

async function render(): Promise<string> {
  const container = document.createElement("div");
  document.body.appendChild(container);
  await act(async () => {
    createRoot(container).render(
      <MantineProvider env="test">
        <PhoneNotices />
      </MantineProvider>
    );
  });
  return container.textContent ?? "";
}

describe("PhoneNotices", () => {
  it("says offline only when the server also failed", async () => {
    stubs.settingsFailed = true;

    expect(await render()).toContain("You are offline");
  });

  it("stays quiet when the browser claims offline but the server answers", async () => {
    expect(await render()).not.toContain("You are offline");
  });
});

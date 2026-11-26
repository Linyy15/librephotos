/**
 * Mantine's PasswordInput with its show/hide button named in the UI language
 * (1.6.0.32): the label was Mantine's English default on every Chinese form.
 */
import { MantineProvider } from "@mantine/core";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import i18n from "../../i18n";
import { PasswordInput } from "./PasswordInput";

let root: ReturnType<typeof createRoot> | undefined;
let container: HTMLDivElement | undefined;

beforeAll(async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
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

async function render() {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root?.render(
      <MantineProvider env="test">
        <PasswordInput label="Password" value="" onChange={() => {}} />
      </MantineProvider>
    );
  });
  return container;
}

describe("PasswordInput", () => {
  it("names the show/hide button in the site language", async () => {
    const view = await render();
    const toggle = view.querySelector("button[aria-label]");
    expect(toggle?.getAttribute("aria-label")).toBe("Show or hide the password");
  });

  it("follows a language change", async () => {
    const view = await render();
    await act(async () => {
      await i18n.changeLanguage("zh_Hans");
    });
    const toggle = view.querySelector("button[aria-label]");
    expect(toggle?.getAttribute("aria-label")).toBe("显示或隐藏密码");
    await act(async () => {
      await i18n.changeLanguage("en");
    });
  });
});

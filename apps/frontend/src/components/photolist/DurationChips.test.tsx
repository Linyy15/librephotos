/** 时长筛选（1.6.0.73）：三个档位各传一个秒数，0 表示不限。 */
import { MantineProvider } from "@mantine/core";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { beforeAll, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { DURATION_CHOICES, DurationChips } from "./DurationChips";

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

async function render(value: number, onChange: (seconds: number) => void): Promise<HTMLElement> {
  const container = document.createElement("div");
  document.body.appendChild(container);
  await act(async () => {
    createRoot(container).render(
      <MantineProvider env="test">
        <DurationChips value={value} onChange={onChange} />
      </MantineProvider>
    );
  });
  return container;
}

describe("the duration chips", () => {
  it("offers any length and three limits", async () => {
    const container = await render(0, () => {});

    expect(container.textContent).toContain("Any length");
    expect(container.textContent).toContain("5 min or longer");
    expect(DURATION_CHOICES.length).toBe(4);
  });

  it("reports the chosen length in seconds", async () => {
    const onChange = vi.fn<(seconds: number) => void>();
    const container = await render(0, onChange);
    const fiveMinutes = Array.from(container.querySelectorAll("label")).find(
      label => label.textContent?.trim() === "5 min or longer"
    );
    if (!fiveMinutes) throw new Error("no chip");

    await act(async () => {
      fiveMinutes.click();
    });

    expect(onChange).toHaveBeenCalledWith(300);
  });
});

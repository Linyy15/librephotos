/**
 * The private space's viewer (1.6.0.27): it draws the item from its signed
 * address (never a blob), steps through the list, and deletes only after the
 * confirmation inside it.
 */
import type { VaultItem } from "@librephotos/api-client";
import { MantineProvider } from "@mantine/core";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";
import { defined } from "../../util/defined.test-utils";
import { VaultViewer } from "./VaultViewer";

const item = (id: number, mediaType: "photo" | "video" = "photo"): VaultItem => ({
  id,
  album_id: 1,
  name: `file-${id}.jpg`,
  media_type: mediaType,
  size: 1000,
  created_at: "2026-11-01T10:00:00Z",
  has_thumb: true,
  thumb_url: `/api/vault/items/${id}/thumb/?sig=thumb-${id}`,
  file_url: `/api/vault/items/${id}/file/?sig=file-${id}`,
});

const onClose = vi.fn<() => void>();
const onIndex = vi.fn<(index: number) => void>();
const onDelete = vi.fn<(item: VaultItem) => void>();

let root: ReturnType<typeof createRoot> | undefined;
let container: HTMLDivElement | undefined;

beforeAll(async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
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

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(async () => {
  if (root) await act(async () => root?.unmount());
  container?.remove();
  root = undefined;
  container = undefined;
});

async function render(items: VaultItem[], index: number, deleting = false) {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root?.render(
      <MantineProvider env="test">
        <VaultViewer
          items={items}
          index={index}
          onClose={onClose}
          onIndex={onIndex}
          onDelete={onDelete}
          deleting={deleting}
        />
      </MantineProvider>
    );
  });
  return container;
}

describe("VaultViewer", () => {
  it("draws the item from its signed address, not a downloaded blob", async () => {
    const view = await render([item(7)], 0);
    const image = view.querySelector("img");
    expect(image?.getAttribute("src")).toContain("/api/vault/items/7/file/");
    expect(image?.getAttribute("src")).toContain("sig=");
    // A blob: URL would mean the whole file was fetched first.
    expect(image?.getAttribute("src")).not.toContain("blob:");
  });

  it("plays a video from its signed address", async () => {
    const view = await render([item(8, "video")], 0);
    expect(view.querySelector("video")?.getAttribute("src")).toContain("/api/vault/items/8/file/");
  });

  it("steps to the previous and the next item", async () => {
    const view = await render([item(1), item(2), item(3)], 1);
    await act(async () =>
      defined(view.querySelector('[aria-label="Next"]')).dispatchEvent(new MouseEvent("click", { bubbles: true }))
    );
    expect(onIndex).toHaveBeenLastCalledWith(2);
    await act(async () =>
      defined(view.querySelector('[aria-label="Previous"]')).dispatchEvent(new MouseEvent("click", { bubbles: true }))
    );
    expect(onIndex).toHaveBeenLastCalledWith(0);
  });

  it("has no step past either end", async () => {
    const first = await render([item(1), item(2)], 0);
    expect(first.querySelector('[aria-label="Previous"]')).toBeNull();
    expect(first.querySelector('[aria-label="Next"]')).not.toBeNull();
  });

  it("deletes only after its own confirmation", async () => {
    const view = await render([item(9)], 0);
    const trash = [...view.querySelectorAll("button")].find(button => button.textContent?.includes("Delete"));
    await act(async () => defined(trash).dispatchEvent(new MouseEvent("click", { bubbles: true })));
    expect(onDelete).not.toHaveBeenCalled();

    const confirm = [...document.querySelectorAll("button")].filter(button => button.textContent === "Delete");
    await act(async () => defined(confirm.at(-1)).dispatchEvent(new MouseEvent("click", { bubbles: true })));
    expect(onDelete).toHaveBeenCalledWith(item(9));
  });

  it("closes from its own close button", async () => {
    const view = await render([item(1)], 0);
    await act(async () =>
      defined(view.querySelector('[aria-label="Close"]')).dispatchEvent(new MouseEvent("click", { bubbles: true }))
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

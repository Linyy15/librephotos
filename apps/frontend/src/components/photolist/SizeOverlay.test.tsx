/**
 * The size on a tile (1.6.0.28): the sorted library grid sorts by size, and a
 * cleanup wants the number on the tile, not one click away in the lightbox.
 */
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { beforeAll, describe, expect, it } from "vitest";
import i18n from "../../i18n";
import { SizeOverlay } from "./SizeOverlay";

beforeAll(async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  await i18n.changeLanguage("en");
});

async function render(size: number | null | undefined) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => {
    root.render(<SizeOverlay item={{ id: "p1", size }} />);
  });
  return { container, root };
}

describe("SizeOverlay", () => {
  it("shows the compact size, and names the full one for assistive tech", async () => {
    const { container, root } = await render(17_200_000_000);
    const badge = container.querySelector("span");
    // A four-character badge fits a 36px tile; "17.2 GB" was clipped there.
    expect(badge?.textContent).toBe("17G");
    expect(badge?.getAttribute("aria-label")).toBe("File size 17.2 GB");
    await act(async () => root.unmount());
  });

  it("shows nothing for a file the scan has not measured", async () => {
    const { container, root } = await render(null);
    expect(container.textContent).toBe("");
    await act(async () => root.unmount());
  });

  it("keeps small sizes in their own unit", async () => {
    const { container, root } = await render(512_000);
    expect(container.textContent).toBe("512k");
    await act(async () => root.unmount());
  });

  it("keeps two digits where the first alone would merge neighbouring files", async () => {
    const { container, root } = await render(2_770_000_000);
    expect(container.textContent).toBe("2.8G");
    await act(async () => root.unmount());
  });
});

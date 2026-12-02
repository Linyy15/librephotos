/** 漫游页（1.6.0.77，1.7.0.11 起为「大图 + 胶片条」）。 */
import { MantineProvider } from "@mantine/core";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { beforeAll, describe, expect, it, vi } from "vitest";
import i18n from "../../i18n";

const stubs = vi.hoisted(() => ({
  exclude: [] as readonly string[],
  videosOnly: false,
}));

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options?: { component?: React.ComponentType }) => ({ options }),
}));

vi.mock("../../components/map/SpotLightbox", () => ({
  SpotLightbox: ({ startId }: { startId: string }) => <div data-lightbox={startId} />,
}));

vi.mock("../../api_client/photos/hooks/useRoamPhotosQuery", () => ({
  useRoamPhotosQuery: (exclude: readonly string[], videosOnly: boolean) => {
    stubs.exclude = exclude;
    stubs.videosOnly = videosOnly;
    // The id and the hash differ, as they do on a real server: the tile must
    // ask for the hash, not for the id (1.7.0.02 fixed a page that asked with
    // the id and so showed five broken tiles).
    const photos = ["a", "b", "c", "d", "e"]
      .filter(letter => !exclude.includes(`uuid-${letter}`))
      .map(letter => ({ id: `uuid-${letter}`, image_hash: `hash-${letter}`, type: "video" }));
    return {
      data: photos,
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn<() => Promise<void>>(),
    };
  },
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

async function render(): Promise<HTMLElement> {
  const { Route } = await import("./roam");
  const container = document.createElement("div");
  document.body.appendChild(container);
  const Component = Route.options.component;
  if (!Component) throw new Error("no component");
  await act(async () => {
    createRoot(container).render(
      <MantineProvider env="test">
        <Component />
      </MantineProvider>
    );
  });
  return container;
}

const thumbSources = (container: HTMLElement) =>
  Array.from(container.querySelectorAll("img")).map(node => node.getAttribute("src"));

const stripChips = (container: HTMLElement) =>
  Array.from(container.querySelectorAll("button")).filter(
    button => button.getAttribute("aria-current") !== null || button.className.includes("chip")
  );

describe("the roam page", () => {
  it("shows the batch and asks for the next one without what it showed", async () => {
    const container = await render();
    const nextButton = Array.from(container.querySelectorAll("button")).find(candidate =>
      candidate.textContent?.includes("Another batch")
    );
    if (!nextButton) throw new Error("no button");
    expect(stubs.exclude).toEqual([]);

    await act(async () => {
      nextButton.click();
    });

    expect(stubs.exclude).toEqual(["uuid-a", "uuid-b", "uuid-c", "uuid-d", "uuid-e"]);
  });

  it("asks for each thumbnail by its hash", async () => {
    const container = await render();
    const sources = thumbSources(container);

    // The large photo and the five strip chips.
    expect(sources).toHaveLength(6);
    for (const source of sources) {
      expect(source).toContain("/media/square_thumbnails/hash-");
      expect(source).not.toContain("uuid-");
    }
  });

  it("switches the large photo from the strip", async () => {
    const container = await render();
    expect(thumbSources(container)[0]).toContain("hash-a");

    await act(async () => {
      stripChips(container)[3]?.click();
    });

    expect(thumbSources(container)[0]).toContain("hash-d");
  });

  it("opens the large photo in the lightbox, where a video plays", async () => {
    const container = await render();
    const large = Array.from(container.querySelectorAll("button")).find(button => button.className.includes("main"));
    if (!large) throw new Error("no large photo");

    await act(async () => {
      large.click();
    });

    expect(container.querySelector("[data-lightbox]")?.getAttribute("data-lightbox")).toBe("uuid-a");
  });

  it("offers videos only", async () => {
    const container = await render();

    expect(container.textContent).toContain("Videos only");
    expect(stubs.videosOnly).toBe(false);
  });
});

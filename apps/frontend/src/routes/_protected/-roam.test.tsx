/** 漫游页（1.6.0.77）：一次 5 个，「再来一批」不重复刚看过的。 */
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
  Link: ({ children }: { children?: React.ReactNode }) => <span>{children}</span>,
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

  it("asks for each tile's thumbnail by its hash", async () => {
    const container = await render();
    const sources = Array.from(container.querySelectorAll("video, img")).map(node => node.getAttribute("src"));

    expect(sources.length).toBeGreaterThan(0);
    for (const source of sources) {
      expect(source).toContain("/media/square_thumbnails/hash-");
      expect(source).not.toContain("uuid-");
    }
  });

  it("offers videos only", async () => {
    const container = await render();

    expect(container.textContent).toContain("Videos only");
    expect(stubs.videosOnly).toBe(false);
  });
});

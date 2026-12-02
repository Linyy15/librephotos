/**
 * The roam layout lab (2026-12-02): every arrangement must draw the same batch, and the picker
 * must switch between them without fetching again.
 */
import type { PigPhoto } from "@librephotos/api-client";
import React from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { defined } from "../../util/defined.test-utils";
import { tempPigPhoto } from "../../util/util";
import { renderInMantine, setUpMantineDom } from "../modals/confirmModal.test-utils";
import { RoamLabPage } from "./RoamLabPage";

vi.mock("../map/SpotLightbox", () => ({
  SpotLightbox: ({ startId }: { startId: string }) => <div data-lightbox={startId} />,
}));

const photos = vi.hoisted(() => ({ data: [] as PigPhoto[] }));

vi.mock("../../api_client/photos/hooks/useRoamPhotosQuery", () => ({
  useRoamPhotosQuery: () => ({
    data: photos.data,
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: () => {},
  }),
}));

vi.mock("../../components/common/MediaThumbnail", () => ({
  MediaThumbnail: ({ imageHash }: { imageHash: string }) => <img alt="" data-thumb={imageHash} />,
}));

const LABELS = ["等大方块", "一大四小", "整行大图", "拼贴", "大图+胶片条"];

const batch = (): PigPhoto[] =>
  Array.from({ length: 5 }, (_unused, index): PigPhoto => ({
    ...tempPigPhoto(`id-${index}`),
    image_hash: `hash-${index}`,
    isTemp: false,
  }));

function pick(container: HTMLElement, label: string): void {
  const index = LABELS.indexOf(label);
  const radios = container.querySelectorAll<HTMLInputElement>('input[type="radio"]');
  if (radios.length > 0) {
    defined(radios[index]).click();
    return;
  }
  const option = Array.from(container.querySelectorAll("label")).find(element => element.textContent === label);
  defined(option).click();
}

beforeAll(setUpMantineDom);

describe("the roam layout lab", () => {
  it("draws all five photos in the equal grid", async () => {
    photos.data = batch();
    const { container } = await renderInMantine(<RoamLabPage />);
    expect(container.querySelectorAll("[data-thumb]")).toHaveLength(5);
  });

  it("switches to every arrangement and keeps drawing the batch", async () => {
    photos.data = batch();
    const { container } = await renderInMantine(<RoamLabPage />);

    for (const label of ["一大四小", "整行大图", "拼贴", "大图+胶片条"]) {
      pick(container, label);
      const expected = label === "大图+胶片条" ? 6 : 5;
      expect(container.querySelectorAll("[data-thumb]").length, label).toBe(expected);
    }
  });

  it("opens the lightbox on a tile, which is where a video plays", async () => {
    photos.data = batch();
    const { container } = await renderInMantine(<RoamLabPage />);

    const tile = defined(
      Array.from(container.querySelectorAll("button")).find(button => button.querySelector("[data-thumb]") !== null)
    );
    tile.click();

    await vi.waitFor(() => {
      expect(defined(container.querySelector("[data-lightbox]")).getAttribute("data-lightbox")).toBe("id-0");
    });
  });

  it("says so when the batch is empty", async () => {
    photos.data = [];
    const { container } = await renderInMantine(<RoamLabPage />);
    expect(container.querySelectorAll("[data-thumb]")).toHaveLength(0);
  });
});
